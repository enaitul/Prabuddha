// Validate registration inputs
const validateRegister = (req, res, next) => {
  const { name, email, phone, college, year, password } = req.body;
  const errors = [];

  if (!name || name.trim().length < 2) errors.push('Name must be at least 2 characters.');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Valid email is required.');
  if (!phone || !/^\d{10}$/.test(phone)) errors.push('Phone must be exactly 10 digits.');
  if (!college || college.trim().length < 2) errors.push('College name is required.');
  if (!year || isNaN(year) || year < 1 || year > 5) errors.push('Year must be between 1 and 5.');
  if (!password || password.length < 6) errors.push('Password must be at least 6 characters.');

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};

// Validate login inputs
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Valid email is required.');
  if (!password || password.length < 1) errors.push('Password is required.');

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};

// Validate query submission
const validateQuery = (req, res, next) => {
  const { question } = req.body;
  if (!question || question.trim().length < 5) {
    return res.status(400).json({ success: false, message: 'Question must be at least 5 characters.' });
  }
  next();
};

module.exports = { validateRegister, validateLogin, validateQuery };