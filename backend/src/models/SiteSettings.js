import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    // Global Theme & Typography Configuration
    theme: {
      fontFamilyPrimary: {
        type: String,
        default: 'Syne, sans-serif',
      },
      fontFamilySecondary: {
        type: String,
        default: 'Inter, sans-serif',
      },
      fontFamilyDisplay: {
        type: String,
        default: 'Syne, sans-serif',
      },
      colorPrimary: {
        type: String,
        default: '#ff5121', // LxL Electric Orange
      },
      colorSecondary: {
        type: String,
        default: '#670b22', // Burgundy
      },
      colorAccentBlue: {
        type: String,
        default: '#055dff', // Electric Royal Blue
      },
      colorBackground: {
        type: String,
        default: '#0a0a0c', // Deep Cinema Dark
      },
      colorSurface: {
        type: String,
        default: '#121216',
      },
      colorText: {
        type: String,
        default: '#ffffff',
      },
      colorTextMuted: {
        type: String,
        default: '#8f9099',
      },
      borderStyle: {
        type: String,
        enum: ['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-full', 'sharp'],
        default: 'rounded-md',
      },
      customCssVars: {
        type: Map,
        of: String,
        default: {},
      },
    },

    // Flexible Dynamic Sections Data (Supports Hero slides, Showreel, Services cards, Work projects, About ethos, Studios, Equipments fleet, Footer)
    sections: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Dynamic Asset & Image Management
    assets: [
      {
        id: String,
        section: {
          type: String,
          required: true,
        },
        key: {
          type: String,
          required: true,
        },
        url: {
          type: String,
          required: true,
        },
        altText: {
          type: String,
          default: '',
        },
        aspectRatio: {
          type: String,
          default: '16:9',
        },
        storageType: {
          type: String,
          enum: ['local', 'cloudinary', 's3', 'external'],
          default: 'local',
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
