const {
  signup,
  login,
  generateRecoveryToken,
  setTradePin,
  verifyTradePin,
  hasTradePin,
  generateResetPinCode,
  verifyResetPinCode,
  resetTradePin,
  resetPassword,
  generateResetPasswordCode,
  updateProfile,
  updateCategory,
  updateEmail,
  updateLanguage,
  requestAccountDeletion,
  cancelAccountDeletion,
  getDeletionStatus,
  getProfileMetrics,
} = require('../services/WelcomeAuthService');

const handleSignup = async (req, res) => {
  try {
    const { businessName, email, password, language } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const { user, token } = await signup(businessName, email, password, language);

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        businessName: user.businessName,
        profilePicture: user.profilePicture,
        location: user.location,
        businessType: user.businessType,
        category: user.category,
        language: user.language || 'English',
        hasPin: false,
      },
    });
  } catch (error) {
    if (error.message === 'Email is already registered') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Signup Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const handleLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const { user, token } = await login(email, password);

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        businessName: user.businessName,
        profilePicture: user.profilePicture,
        location: user.location,
        businessType: user.businessType,
        category: user.category,
        language: user.language || 'English',
        hasPin: !!user.tradePin,
      },
    });
  } catch (error) {
    if (error.message === 'Invalid email or password') {
      return res.status(401).json({ message: error.message });
    }
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const setupPin = async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({ message: 'PIN is required' });
    }

    if (pin.length !== 4) {
      return res.status(400).json({ message: 'PIN must be 4 digits' });
    }

    const user = await setTradePin(req.user.id, pin);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ message: 'PIN set successfully' });
  } catch (error) {
    if (error.message === 'PIN already set') {
      return res
        .status(400)
        .json({ message: 'Trade PIN has already been set. Use your existing PIN.' });
    }
    console.error('Setup PIN Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const verifyPin = async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({ message: 'PIN is required' });
    }

    const isValid = await verifyTradePin(req.user.id, pin);

    if (!isValid) {
      return res.status(401).json({ valid: false, message: 'Invalid PIN. Please try again.' });
    }

    res.status(200).json({ valid: true, message: 'PIN verified' });
  } catch (error) {
    console.error('Verify PIN Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const checkHasPin = async (req, res) => {
  try {
    const hasPinSet = await hasTradePin(req.user.id);
    res.status(200).json({ hasPin: hasPinSet });
  } catch (error) {
    console.error('Check Has PIN Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const uploadProfilePicture = async (req, res) => {
  try {
    const { profilePicture } = req.body;

    if (!profilePicture) {
      return res.status(400).json({ message: 'profilePicture is required' });
    }

    const WelcomeUser = require('../models/WelcomeUser');
    const user = await WelcomeUser.findOneAndUpdate(
      { _id: req.user.id },
      { profilePicture },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'Profile picture updated successfully',
      user: {
        id: user._id,
        email: user.email,
        businessName: user.businessName,
        profilePicture: user.profilePicture,
        location: user.location,
        businessType: user.businessType,
        category: user.category,
      },
    });
  } catch (error) {
    console.error('Upload Profile Picture Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const handleUpdateProfile = async (req, res) => {
  try {
    const { businessName, location, businessType, language } = req.body;

    const updatedUser = await updateProfile(req.user.id, {
      businessName,
      location,
      businessType,
      language,
    });

    res.status(200).json({
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        businessName: updatedUser.businessName,
        location: updatedUser.location,
        businessType: updatedUser.businessType,
        profilePicture: updatedUser.profilePicture,
        category: updatedUser.category,
        language: updatedUser.language || 'English',
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const handleUpdateCategory = async (req, res) => {
  try {
    const { category } = req.body;
    if (!category) {
      return res.status(400).json({ message: 'Category is required' });
    }

    const updatedUser = await updateCategory(req.user.id, category);

    res.status(200).json({
      message: 'Category updated successfully',
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        category: updatedUser.category,
      },
    });
  } catch (error) {
    console.error('Update Category Error:', error);
    res.status(500).json({ message: error.message || 'Internal server error' });
  }
};

const handleUpdateEmail = async (req, res) => {
  try {
    const { newEmail } = req.body;
    if (!newEmail) {
      return res.status(400).json({ message: 'New email is required' });
    }

    const updatedUser = await updateEmail(req.user.id, newEmail);

    res.status(200).json({
      message: 'Email updated successfully',
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        emailChangeCount: updatedUser.emailChangeCount,
        emailChangeResetDate: updatedUser.emailChangeResetDate,
      },
    });
  } catch (error) {
    console.error('Update Email Error:', error);
    res.status(500).json({ message: error.message || 'Internal server error' });
  }
};

const sendResetCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const result = await generateResetPinCode(email);
    const isDelivered = result?.delivery?.delivered ?? false;

    const responsePayload = {
      message: isDelivered ? 'Reset code sent successfully' : 'Reset code generated successfully',
      delivered: isDelivered,
    };

    if (!isDelivered && process.env.NODE_ENV !== 'production') {
      responsePayload.devCode = result.code;
      responsePayload.deliveryNote =
        'Email service not configured or unavailable. Use the provided verification code.';
    }

    res.status(200).json(responsePayload);
  } catch (error) {
    if (error.message === 'User not found') {
      return res.status(404).json({ message: error.message });
    }
    console.error('Send Reset Code Error:', error);
    res.status(500).json({ message: error.message || 'Internal server error' });
  }
};

const verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and code are required' });
    }

    const purpose = req.path.startsWith('/forgot-password') ? 'password-reset' : 'pin-reset';
    const user = await verifyResetPinCode(email, code, purpose);
    const tokenPurpose = purpose === 'password-reset' ? 'password-reset' : 'pin-reset';
    const resetToken = generateRecoveryToken(user._id, tokenPurpose);
    res.status(200).json({ message: 'Code verified successfully', resetToken });
  } catch (error) {
    if (
      error.message === 'User not found' ||
      error.message === 'Invalid reset code' ||
      error.message === 'Reset code has expired' ||
      error.message === 'Recovery token is invalid or expired'
    ) {
      return res.status(400).json({ message: error.message });
    }
    console.error('Verify Reset Code Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const resetPin = async (req, res) => {
  try {
    const { newPin } = req.body;
    if (!newPin) {
      return res.status(400).json({ message: 'New PIN is required' });
    }

    if (newPin.length !== 4) {
      return res.status(400).json({ message: 'PIN must be 4 digits' });
    }

    await resetTradePin(req.user.id, newPin);
    res.status(200).json({ message: 'PIN reset successfully' });
  } catch (error) {
    if (
      error.message === 'User not found' ||
      error.message === 'Invalid reset code' ||
      error.message === 'Reset code has expired' ||
      error.message === 'Recovery token is invalid or expired'
    ) {
      return res.status(400).json({ message: error.message });
    }
    console.error('Reset PIN Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const resetUserPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword) {
      return res.status(400).json({ message: 'New password is required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    await resetPassword(req.user.id, newPassword);
    res.status(200).json({ message: 'Password reset successfully' });
  } catch (error) {
    if (
      error.message === 'User not found' ||
      error.message === 'Invalid reset code' ||
      error.message === 'Reset code has expired'
    ) {
      return res.status(400).json({ message: error.message });
    }
    console.error('Reset Password Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const sendPasswordResetCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const result = await generateResetPasswordCode(email);
    const isDelivered = result?.delivery?.delivered ?? false;

    const responsePayload = {
      message: isDelivered
        ? 'Password reset code sent successfully'
        : 'Password reset code generated successfully',
      delivered: isDelivered,
    };

    if (!isDelivered && process.env.NODE_ENV !== 'production') {
      responsePayload.devCode = result.code;
      responsePayload.deliveryNote =
        'Email service not configured or unavailable. Use the provided verification code.';
    }

    res.status(200).json(responsePayload);
  } catch (error) {
    if (error.message === 'User not found') {
      return res.status(404).json({ message: error.message });
    }
    console.error('Send Password Reset Code Error:', error);
    res.status(500).json({ message: error.message || 'Internal server error' });
  }
};

const getProfile = async (req, res) => {
  try {
    const WelcomeUser = require('../models/WelcomeUser');
    const user = await WelcomeUser.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      user: {
        id: user._id,
        email: user.email,
        businessName: user.businessName,
        profilePicture: user.profilePicture,
        location: user.location,
        businessType: user.businessType,
        category: user.category,
        language: user.language || 'English',
        hasPin: !!user.tradePin,
      },
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const handleUpdateLanguage = async (req, res) => {
  try {
    const { language } = req.body;
    if (!language) {
      return res.status(400).json({ message: 'Language is required' });
    }

    const updatedUser = await updateLanguage(req.user.id, language);
    res.status(200).json({
      message: 'Language updated successfully',
      language: updatedUser.language,
    });
  } catch (error) {
    console.error('Update Language Error:', error);
    res.status(400).json({ message: error.message || 'Failed to update language' });
  }
};

const handleRequestDeletion = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { confirmationText } = req.body;
    const result = await requestAccountDeletion(userId, confirmationText);
    res.status(200).json(result);
  } catch (error) {
    console.error('Request Account Deletion Error:', error);
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      success: false,
      message: error.message || 'Failed to process account deletion request',
    });
  }
};

const handleCancelDeletion = async (req, res) => {
  try {
    const userId = req.user?.id;
    const result = await cancelAccountDeletion(userId);
    res.status(200).json(result);
  } catch (error) {
    console.error('Cancel Account Deletion Error:', error);
    const statusCode = error.status || 500;
    res
      .status(statusCode)
      .json({ success: false, message: error.message || 'Failed to cancel deletion request' });
  }
};

const handleGetDeletionStatus = async (req, res) => {
  try {
    const userId = req.user?.id;
    const result = await getDeletionStatus(userId);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Get Deletion Status Error:', error);
    res
      .status(500)
      .json({ success: false, message: error.message || 'Failed to retrieve deletion status' });
  }
};

const handleGetProfileMetrics = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const metrics = await getProfileMetrics(userId);
    res.status(200).json({ success: true, ...metrics });
  } catch (error) {
    console.error('Get Profile Metrics Error:', error);
    res
      .status(500)
      .json({ success: false, message: error.message || 'Failed to retrieve profile metrics' });
  }
};

module.exports = {
  handleSignup,
  handleLogin,
  setupPin,
  verifyPin,
  checkHasPin,
  uploadProfilePicture,
  sendResetCode,
  verifyResetCode,
  resetPin,
  resetUserPassword,
  sendPasswordResetCode,
  handleUpdateProfile,
  handleUpdateCategory,
  handleUpdateEmail,
  handleUpdateLanguage,
  getProfile,
  handleRequestDeletion,
  handleCancelDeletion,
  handleGetDeletionStatus,
  handleGetProfileMetrics,
};
