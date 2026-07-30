import bcrypt from "bcryptjs";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { generateAccessToken, generateRefreshToken } from "../utils/token.js";

const register = async (req, res) => {
  try {
    // 0. Receive Data & Validate (Basic check)
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // 1. Find existing email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create user instance & 4. Save to database
    // (Using User.create handles both instantiation and saving in one step)
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // 5. Generate tokens
    const accessToken = generateAccessToken(newUser._id);
    const refreshToken = generateRefreshToken(newUser._id);

    // Optional but highly recommended: Save the refresh token to the database 
    // since your User schema has a refreshToken field
    newUser.refreshToken = refreshToken;
    await newUser.save();

    // 6. Send response
    // We send back the user details (excluding password) and the tokens
    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isVerified: newUser.isVerified,
      },
      accessToken,
      refreshToken,
    });

  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'auth.register_error', err: error.message }, 'Registration Error');
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const login = async (req, res) => {
  try {
    // 1. Receive Email and Password
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // 2. Find User
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 3. Compare Password
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 4. Generate Tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // 5. Store Refresh Token
    user.refreshToken = refreshToken;
    await user.save();

    // 6. Response
    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
      accessToken,
      refreshToken,
    });

  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'auth.login_error', err: error.message }, 'Login Error');
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ message: "Refresh token is required" });
    }

    // 1. Verify the token signature and expiration
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    // 2. Check if the token exists in the database for this user
    const user = await User.findById(decoded.userId);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(403).json({ message: "Invalid or expired refresh token" });
    }

    // 3. Generate a brand new Access Token
    const newAccessToken = generateAccessToken(user._id);

    return res.status(200).json({
      accessToken: newAccessToken
    });

  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'auth.refresh_error', err: error.message }, 'Refresh Token Error');
    return res.status(403).json({ message: "Invalid or expired refresh token" });
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    // Find the user with this specific refresh token
    const user = await User.findOne({ refreshToken });
    
    if (!user) {
      return res.status(200).json({ message: "Logged out successfully" }); 
    }

    // Clear the token from the database
    user.refreshToken = undefined;
    await user.save();

    return res.status(200).json({ message: "Logged out successfully" });

  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'auth.logout_error', err: error.message }, 'Logout Error');
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const getProfile = async (req, res) => {
  try {
    // req.user.userId comes from the authMiddleware
    const user = await User.findById(req.user.userId).select("-password"); // Exclude the password field
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user });
  } catch (error) {
    const logger = (await import('../utils/pinoLogger.js')).default;
    logger.error({ event: 'auth.get_profile_error', err: error.message }, 'Get Profile Error');
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Add it to your exports at the bottom
export { register, login, refresh, logout, getProfile };