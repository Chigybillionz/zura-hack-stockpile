export function createTransactionCommitter() {
  let status = "idle";

  return async function commitTransaction({ authorize, save, onComplete }) {
    if (status !== "idle") return false;
    status = "pending";

    try {
      await authorize();
      const savedEntry = await save();
      await onComplete(savedEntry);
      status = "completed";
      return true;
    } catch (error) {
      status = "idle";
      throw error;
    }
  };
}
