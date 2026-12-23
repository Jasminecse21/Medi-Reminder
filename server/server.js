
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

const medicineRoutes = require('./routes/medicineRoutes');
const authRoutes = require('./routes/authRoutes');

app.use(cors());
app.use(express.json());

// Existing medicine API
app.use('/api/medicines', medicineRoutes);

// New authentication API
app.use('/api/auth', authRoutes);

console.log("Mongo URI exists:", !!process.env.MONGO_URI);
console.log("Connecting to MongoDB...");
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 10000
})
  .then(() => {
    console.log("MongoDB Connected Successfully!");
  })
  .catch((err) => {
    console.log("MongoDB Connection Error:", err.message);
  });

app.get('/', (req, res) => {
  res.send('Medicine Reminder API is running!');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
