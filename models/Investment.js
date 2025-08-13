const mongoose = require('mongoose');

const investmentSchema = new mongoose.Schema({
  assetName: {
    type: String,
    required: [true, 'Asset name is required'],
    trim: true,
    minlength: [2, 'Asset name must be at least 2 characters long'],
    maxlength: [100, 'Asset name cannot exceed 100 characters']
  },
  assetType: {
    type: String,
    required: [true, 'Asset type is required'],
    enum: {
      values: ['Startup', 'Crypto Fund', 'Farmland', 'Collectible', 'Other'],
      message: '{VALUE} is not a supported asset type'
    }
  },
  investedAmount: {
    type: Number,
    required: [true, 'Invested amount is required'],
    min: [0, 'Invested amount cannot be negative']
  },
  currentValue: {
    type: Number,
    required: [true, 'Current value is required'],
    min: [0, 'Current value cannot be negative']
  },
  investmentDate: {
    type: Date,
    required: [true, 'Investment date is required'],
    validate: {
      validator: function(v) {
        return v <= new Date();
      },
      message: 'Investment date cannot be in the future'
    }
  },
  owners: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  documents: [{
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  valueHistory: [{
    value: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  }]
}, {
  timestamps: true
});

investmentSchema.pre('save', function(next) {
  if (this.isModified('currentValue')) {
    this.valueHistory.push({
      value: this.currentValue,
      updatedBy: this.lastUpdatedBy
    });
  }
  next();
});

investmentSchema.methods.getReturnPercentage = function() {
  return ((this.currentValue - this.investedAmount) / this.investedAmount) * 100;
};

investmentSchema.methods.getLatestValuation = function() {
  if (this.valueHistory.length === 0) return null;
  return this.valueHistory[this.valueHistory.length - 1];
};

investmentSchema.statics.findByType = function(type) {
  return this.find({ assetType: type });
};

investmentSchema.statics.getTotalPortfolioValue = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalValue: { $sum: '$currentValue' },
        totalInvested: { $sum: '$investedAmount' }
      }
    }
  ]);
};

module.exports = mongoose.model('Investment', investmentSchema);