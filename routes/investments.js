const express = require('express');
const router = express.Router();
const Investment = require('../models/Investment');
const { auth, adminAuth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const match = {};
    const sort = {};

    if (req.query.assetType) {
      match.assetType = req.query.assetType;
    }

    if (req.query.startDate) {
      match.investmentDate = { $gte: new Date(req.query.startDate) };
    }
    if (req.query.endDate) {
      match.investmentDate = { ...match.investmentDate, $lte: new Date(req.query.endDate) };
    }

    if (req.query.sortBy) {
      const parts = req.query.sortBy.split(':');
      sort[parts[0]] = parts[1] === 'desc' ? -1 : 1;
    }

    const investments = await Investment.find(match)
      .populate('owners', 'username email')
      .populate('createdBy', 'username')
      .populate('lastUpdatedBy', 'username')
      .sort(sort);

    res.send(investments);
  } catch (error) {
    res.status(500).send({ error: 'Error fetching investments' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const investment = await Investment.findById(req.params.id)
      .populate('owners', 'username email')
      .populate('createdBy', 'username')
      .populate('lastUpdatedBy', 'username')
      .populate('valueHistory.updatedBy', 'username');

    if (!investment) {
      return res.status(404).send({ error: 'Investment not found' });
    }

    res.send(investment);
  } catch (error) {
    res.status(500).send({ error: 'Error fetching investment' });
  }
});

router.post('/', auth, adminAuth, async (req, res) => {
  try {
    const investment = new Investment({
      ...req.body,
      createdBy: req.user._id,
      lastUpdatedBy: req.user._id,
      valueHistory: [{
        value: req.body.currentValue,
        updatedBy: req.user._id
      }]
    });

    await investment.save();
    await investment.populate('owners', 'username email');
    res.status(201).send(investment);
  } catch (error) {
    res.status(400).send({
      error: 'Error creating investment',
      details: error.message
    });
  }
});

router.patch('/:id', auth, adminAuth, async (req, res) => {
  const updates = Object.keys(req.body);
  const allowedUpdates = [
    'assetName',
    'currentValue',
    'notes',
    'owners',
    'documents'
  ];
  
  const isValidOperation = updates.every(update => allowedUpdates.includes(update));

  if (!isValidOperation) {
    return res.status(400).send({ error: 'Invalid updates' });
  }

  try {
    const investment = await Investment.findById(req.params.id);
    
    if (!investment) {
      return res.status(404).send({ error: 'Investment not found' });
    }

    updates.forEach(update => {
      investment[update] = req.body[update];
    });
    
    investment.lastUpdatedBy = req.user._id;
    await investment.save();
    
    await investment
      .populate('owners', 'username email')
      .populate('createdBy', 'username')
      .populate('lastUpdatedBy', 'username')
      .populate('valueHistory.updatedBy', 'username');

    res.send(investment);
  } catch (error) {
    res.status(400).send({
      error: 'Error updating investment',
      details: error.message
    });
  }
});

router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const investment = await Investment.findByIdAndDelete(req.params.id);
    
    if (!investment) {
      return res.status(404).send({ error: 'Investment not found' });
    }

    res.send(investment);
  } catch (error) {
    res.status(500).send({ error: 'Error deleting investment' });
  }
});

router.get('/summary/portfolio', auth, async (req, res) => {
  try {
    const summary = await Investment.getTotalPortfolioValue();
    
    if (summary.length === 0) {
      return res.send({
        totalValue: 0,
        totalInvested: 0,
        totalReturn: 0,
        returnPercentage: 0
      });
    }

    const { totalValue, totalInvested } = summary[0];
    const totalReturn = totalValue - totalInvested;
    const returnPercentage = (totalReturn / totalInvested) * 100;

    res.send({
      totalValue,
      totalInvested,
      totalReturn,
      returnPercentage
    });
  } catch (error) {
    res.status(500).send({ error: 'Error getting portfolio summary' });
  }
});

router.get('/summary/by-type', auth, async (req, res) => {
  try {
    const summary = await Investment.aggregate([
      {
        $group: {
          _id: '$assetType',
          totalValue: { $sum: '$currentValue' },
          totalInvested: { $sum: '$investedAmount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.send(summary);
  } catch (error) {
    res.status(500).send({ error: 'Error getting investments by type' });
  }
});

module.exports = router;