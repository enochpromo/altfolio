require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Investment = require('../models/Investment');

const users = [
  {
    username: "admin",
    password: "admin123",
    role: "admin",
    email: "admin@altfolio.com"
  },
  {
    username: "viewer",
    password: "viewer123",
    role: "viewer",
    email: "viewer@altfolio.com"
  }
];

const createSampleInvestments = async (adminUserId, viewerUserId) => {
  const investments = [
    {
      assetName: "Tech Startup XYZ",
      assetType: "Startup",
      investedAmount: 50000,
      currentValue: 75000,
      investmentDate: new Date('2023-06-15'),
      owners: [adminUserId, viewerUserId],
      createdBy: adminUserId,
      lastUpdatedBy: adminUserId,
      notes: "Series A investment in AI technology startup",
      valueHistory: [{
        value: 75000,
        date: new Date(),
        updatedBy: adminUserId
      }]
    },
    {
      assetName: "Bitcoin Fund Alpha",
      assetType: "Crypto Fund",
      investedAmount: 25000,
      currentValue: 35000,
      investmentDate: new Date('2023-08-01'),
      owners: [adminUserId],
      createdBy: adminUserId,
      lastUpdatedBy: adminUserId,
      notes: "Diversified crypto fund with focus on Bitcoin and Ethereum",
      valueHistory: [{
        value: 35000,
        date: new Date(),
        updatedBy: adminUserId
      }]
    },
    {
      assetName: "Midwest Farmland Portfolio",
      assetType: "Farmland",
      investedAmount: 100000,
      currentValue: 110000,
      investmentDate: new Date('2023-03-10'),
      owners: [adminUserId, viewerUserId],
      createdBy: adminUserId,
      lastUpdatedBy: adminUserId,
      notes: "200 acres of prime farmland in Iowa",
      valueHistory: [{
        value: 110000,
        date: new Date(),
        updatedBy: adminUserId
      }]
    },
    {
      assetName: "Rare Wine Collection",
      assetType: "Collectible",
      investedAmount: 15000,
      currentValue: 18500,
      investmentDate: new Date('2023-09-20'),
      owners: [viewerUserId],
      createdBy: adminUserId,
      lastUpdatedBy: adminUserId,
      notes: "Vintage Bordeaux collection from 1990s",
      valueHistory: [{
        value: 18500,
        date: new Date(),
        updatedBy: adminUserId
      }]
    },
    {
      assetName: "Green Energy Fund",
      assetType: "Other",
      investedAmount: 75000,
      currentValue: 82000,
      investmentDate: new Date('2023-11-05'),
      owners: [adminUserId],
      createdBy: adminUserId,
      lastUpdatedBy: adminUserId,
      notes: "Investment in renewable energy projects",
      valueHistory: [{
        value: 82000,
        date: new Date(),
        updatedBy: adminUserId
      }]
    }
  ];

  return await Investment.create(investments);
};

const initializeDb = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/altfolio');
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await Investment.deleteMany({});
    console.log('Cleared existing data');

    const createdUsers = await User.create(users);
    console.log('Created users');

    const adminUser = createdUsers.find(user => user.role === 'admin');
    const viewerUser = createdUsers.find(user => user.role === 'viewer');

    await createSampleInvestments(adminUser._id, viewerUser._id);
    console.log('Created sample investments');

    console.log('Database initialization completed');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
};

initializeDb();