
const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  dosage: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  taken: {
    type: Boolean,
    default: false
  },
  takenAt: {
    type: Date,
    default: null
  }
});

module.exports = mongoose.model('Medicine', medicineSchema);
