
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

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully!'))
  .catch(err => console.log(err));

app.get('/', (req, res) => {
  res.send('Medicine Reminder API is running!');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
