
const express = require('express');
const router = express.Router();

const Medicine = require('../models/Medicine');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all medicine routes
router.use(authMiddleware);

// GET: Fetch logged-in user's medicines
router.get('/', async (req, res) => {
  try {
    const medicines = await Medicine.find({
      user: req.user.id
    });

    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add medicine
router.post('/', async (req, res) => {
  try {
    const medicine = new Medicine({
      ...req.body,
      user: req.user.id
    });

    const savedMedicine = await medicine.save();
    res.status(201).json(savedMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update medicine
router.put('/:id', async (req, res) => {
  try {
    const allowedFields = [
      'name',
      'dosage',
      'time',
      'date',
      'taken'
    ];

    const updateData = {};

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updateData[field] = req.body[field];
      }
    });

    if (updateData.taken === true) {
      updateData.takenAt = new Date();
    }

    if (updateData.taken === false) {
      updateData.takenAt = null;
    }

    const updatedMedicine = await Medicine.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id
      },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedMedicine) {
      return res.status(404).json({
        message: 'Medicine not found'
      });
    }

    res.json(updatedMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Delete medicine
router.delete('/:id', async (req, res) => {
  try {
    const deletedMedicine = await Medicine.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!deletedMedicine) {
      return res.status(404).json({
        message: 'Medicine not found'
      });
    }

    res.json({
      message: 'Medicine deleted successfully'
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
