const Notification = require('../models/Notification');
const NotificationSettings = require('../models/NotificationSettings');

// @desc    Get all notifications for the logged-in user
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.status(200).json(notifications);
  } catch (error) {
    console.error('Get Notifications Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user.id,
      read: false,
    });
    res.status(200).json({ count });
  } catch (error) {
    console.error('Get Unread Count Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Mark a single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({ _id: req.params.id, user: req.user.id });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    notification.read = true;
    await notification.save();
    res.status(200).json(notification);
  } catch (error) {
    console.error('Mark As Read Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, read: false },
      { $set: { read: true } }
    );
    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark All As Read Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Delete a single notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOne({ _id: req.params.id, user: req.user.id });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await notification.deleteOne();
    res.status(200).json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Delete Notification Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get notification settings for the authenticated user
// @route   GET /api/notifications/settings
// @access  Private
const getNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;

    let settings = await NotificationSettings.findOne({ user: userId });

    if (!settings) {
      settings = await NotificationSettings.create({
        user: userId,
        dailySummary: false,
        dailySummaryTime: '18:00',
        priceChangeAlerts: true,
      });
    }

    res.status(200).json({
      success: true,
      settings: {
        dailySummary: settings.dailySummary,
        dailySummaryTime: settings.dailySummaryTime,
        priceChangeAlerts: settings.priceChangeAlerts,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get Notification Settings Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update notification settings for the authenticated user
// @route   PUT /api/notifications/settings
// @access  Private
const updateNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      dailySummary,
      dailySummaryTime,
      priceChangeAlerts,
    } = req.body;

    // Validate dailySummaryTime format if provided
    if (dailySummaryTime !== undefined && dailySummaryTime !== '') {
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (typeof dailySummaryTime !== 'string' || !timeRegex.test(dailySummaryTime)) {
        return res.status(400).json({ message: 'Invalid time format (HH:MM expected)' });
      }
    }

    const updateData = {};
    if (dailySummary !== undefined) updateData.dailySummary = Boolean(dailySummary);
    if (dailySummaryTime !== undefined && dailySummaryTime !== '') updateData.dailySummaryTime = dailySummaryTime;
    if (priceChangeAlerts !== undefined) updateData.priceChangeAlerts = Boolean(priceChangeAlerts);

    const settings = await NotificationSettings.findOneAndUpdate(
      { user: userId },
      { $set: updateData },
      { returnDocument: 'after', upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Notification settings updated successfully',
      settings: {
        dailySummary: settings.dailySummary,
        dailySummaryTime: settings.dailySummaryTime,
        priceChangeAlerts: settings.priceChangeAlerts,
        createdAt: settings.createdAt,
        updatedAt: settings.updatedAt,
      },
    });
  } catch (error) {
    console.error('Update Notification Settings Error:', error);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getNotificationSettings,
  updateNotificationSettings,
};
