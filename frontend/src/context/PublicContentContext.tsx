import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API_BASE, getStoredToken } from '../admin/api';

// =========================================================================
// Public Website Dynamic CMS Types
// =========================================================================

export interface HeroSlideItem {
  id: string;
  src: string;
  alt: string;
}

export interface ServiceCardItem {
  id: string;
  title: string;
  image: string;
  description: string;
  deliverables: string[];
}

export interface EventVideoItem {
  id: string;
  title: string;
  url: string;
  mobileUrl?: string;
  poster?: string;
}

export interface WorkProjectItem {
  id: string;
  title: string;
  stencilTitle: string;
  category: string;
  image: string;
  client: string;
  services: string[];
  description: string;
  location?: string;
  eventDate?: string;
  highlights?: string[];
  galleryImages?: string[];
  galleryVideos?: EventVideoItem[];
}

export interface AboutValueItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface PublicLinkItem {
  id: string;
  label: string;
  href: string;
}

export interface PublicSocialItem {
  id: string;
  platform: string;
  url: string;
}

export interface TeamMemberCmsItem {
  id: string;
  name: string;
  role: string;
  department: string;
  bio?: string;
  adminPhotoUrl?: string;
  defaultAvatarUrl?: string;
  photoSource: 'profile' | 'admin';
  linkedEmail?: string;
  visible: boolean;
  socials?: PublicSocialItem[];
}

export interface PublicSiteContent {
  hero: {
    line1: string;
    scriptWord: string;
    line3: string;
    brandPrefix: string;
    brandSuffix: string;
    headline: string;
    eyebrow: string;
    subheadline: string;
    ctaText: string;
    ctaLink: string;
    secondaryCtaText: string;
    secondaryCtaLink: string;
    slides: HeroSlideItem[];
  };
  showreel: {
    videoUrl: string;
    posterUrl: string;
    mobileVideoUrl: string;
    mobilePosterUrl: string;
    statementStart: string;
    highlightWord1: string;
    statementMiddle: string;
    highlightWord2: string;
    statementEnd: string;
  };
  services: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaText: string;
    items: ServiceCardItem[];
  };
  work: {
    eyebrow: string;
    title: string;
    categories: string[];
    projects: WorkProjectItem[];
  };
  about: {
    eyebrow: string;
    title: string;
    description: string;
    teamImage: string;
    badgeTitle: string;
    badgeDescription: string;
    bulletPoints: Array<{ title: string; description: string }>;
    values: AboutValueItem[];
  };
  team: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    categories: string[];
    members: TeamMemberCmsItem[];
  };
  studios: {
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
    image: string;
  };
  footer: {
    calloutThumbnail: string;
    calloutPrefix: string;
    calloutScript: string;
    calloutSuffix: string;
    calloutBtnText: string;
    whatsappNumber: string;
    whatsappPrefill: string;
    tagline: string;
    locationTitle: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
    copyrightText: string;
    quickLinks: PublicLinkItem[];
    socialLinks: PublicSocialItem[];
  };
}

// =========================================================================
// Default Initial Content (Exact Current Production Website Content)
// =========================================================================

export const DEFAULT_PUBLIC_SITE_CONTENT: PublicSiteContent = {
  hero: {
    line1: 'REAL CRAFT.',
    scriptWord: 'Real people.',
    line3: 'REAL RESULTS.',
    brandPrefix: 'Cine',
    brandSuffix: 'craft',
    headline: 'WE CRAFT VISIONARY CINEMATIC EXPERIENCES',
    eyebrow: 'CineCraft Media & Production',
    subheadline:
      'Next-generation film production, commercial storytelling, and post-production mastery.',
    ctaText: 'Explore Projects',
    ctaLink: '#featured-projects',
    secondaryCtaText: 'Our Services',
    secondaryCtaLink: '#services-stack',
    slides: [
      { id: 'slide-1', src: '/media/VHP07150.webp', alt: 'Cinecraft Media Behind The Scenes' },
      { id: 'slide-2', src: '/media/IMG_8964.webp', alt: 'Cinecraft Media Cinematic Shoot' },
      { id: 'slide-3', src: '/media/VHP07326.webp', alt: 'Cinecraft Media Cinematic Shoot' },
      { id: 'slide-4', src: '/media/DJI_20241130130924_0004_D.webp', alt: 'Cinecraft Media Aerial Production' },
      { id: 'slide-5', src: '/media/DSC02230.webp', alt: 'Cinecraft Media On-Set Photography' },
      { id: 'slide-6', src: '/media/VHP07118.webp', alt: 'Cinecraft Media Production Stills' },
      { id: 'slide-7', src: '/media/VHP07253.webp', alt: 'Cinecraft Media Unit Stills' },
    ],
  },
  showreel: {
    videoUrl: '/videos/intro.webm',
    posterUrl:
      'https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a20614be7191d93e8cfd0cf_Screenshot%202026-06-03%20at%2017.40.47.avif',
    mobileVideoUrl: '',
    mobilePosterUrl: '',
    statementStart: 'CINECRAFT MEDIA PRODUCES 360° CREATIVE CAMPAIGNS FOR SOME OF THE ',
    highlightWord1: 'biggest',
    statementMiddle:
      ' NAMES IN ENTERTAINMENT. FROM KEY ART TO SOCIAL ASSETS, UNIT PHOTOGRAPHY TO EPKS, WE MAKE SURE EVERY ASSET IS PERFECTLY ALIGNED, CONSISTENTLY ',
    highlightWord2: 'brilliant',
    statementEnd: ' AND DELIVERED WITHOUT FUSS.',
  },
  services: {
    eyebrow: 'Our',
    title: 'SERVICES',
    subtitle:
      'From concept through to delivery, we create and produce campaigns that are thoughtful, collaborative, and built to land across every touchpoint.',
    ctaText: 'All services',
    items: [
      {
        id: 'photography',
        title: 'PHOTOGRAPHY',
        image: '/media/services/photography.jpg',
        description:
          'Capturing defining moments with precision, creative composition, and vivid color fidelity across high-fashion editorials, live concerts, and brand campaigns.',
        deliverables: [
          'Fashion & Editorial Stills',
          'Live Concert & Festival Coverage',
          'Brand & Commercial Product Shoots',
          'High-Res Retouched Masters',
        ],
      },
      {
        id: 'videography',
        title: 'VIDEOGRAPHY',
        image: '/media/services/videography.jpg',
        description:
          'Dynamic, agile video production for live events, digital campaigns, aftermovies, and brand commercials with seamless handheld and gimbal stabilization.',
        deliverables: [
          'Commercial & Aftermovie Coverage',
          'Multi-Cam Concert Captures',
          'Gimbal & Motion Tracking',
          '4K High Bitrate Broadcast Masters',
        ],
      },
      {
        id: 'cinematography',
        title: 'CINEMATOGRAPHY',
        image: '/media/services/cinematography.jpg',
        description:
          'Full-spectrum cinema direction, master framing, and dramatic camera movement crafted to bring high-impact visual stories, music videos, and commercial narratives to life.',
        deliverables: [
          'High-End Feature & Commercial Shoots',
          'Anamorphic & Prime Lens Mastery',
          'Lighting Design & Mood Realization',
          'Directorial Vision & Storyboards',
        ],
      },
      {
        id: 'commercial-drone',
        title: 'COMMERCIAL DRONE',
        image: '/media/services/commercial_drone.jpg',
        description:
          'Licensed high-altitude aerial cinematography, dual-operator cinema drone packages, and precision aerial survey tailored for high-end commercials, films, and industrial showcases.',
        deliverables: [
          'DGCA Certified Drone Pilots',
          'DJI Inspire 3 & Mavic Cine Fleet',
          'High-Altitude 8K ProRes RAW',
          'Dual Operator Master Wheels Control',
        ],
      },
      {
        id: 'fpv-drone-project',
        title: 'FPV DRONE PROJECT',
        image: '/media/services/fpv_drone.jpg',
        description:
          'Adrenaline-fueled high-speed FPV tracking, cinelifter high-velocity chase sequences, and seamless indoor fly-throughs delivering angles impossible with standard cameras.',
        deliverables: [
          'Custom High-Speed Cinelifter Rigs',
          'Automotive Chase & Action Sports Tracking',
          'Micro-FPV One-Take Indoor Fly-Throughs',
          'Ultra-Smooth GyroFlow Stabilization',
        ],
      },
      {
        id: 'graphics-designing',
        title: 'GRAPHICS DESIGNING',
        image: '/media/services/graphics_designing.jpg',
        description:
          'Bespoke visual identity systems, theater-grade key-art posters, typography, brand collateral, and high-impact digital marketing assets built to command attention.',
        deliverables: [
          'Movie & Show Teaser Key Art',
          'Typography & Brand Identity Design',
          'Social Media Campaign Systems',
          'Large-Format Print & Billboard Assets',
        ],
      },
      {
        id: 'animation',
        title: 'ANIMATION',
        image: '/media/services/animation.jpg',
        description:
          'Imaginative 2D and 3D animation, stylized character design, kinetic typography, and motion graphics that explain complex ideas and craft unforgettable narrative worlds.',
        deliverables: [
          '3D Character Modeling & Rigging',
          'Kinetic Motion Typography',
          '2D/3D Explainer & Product Animations',
          'Broadcast Package Design & Openers',
        ],
      },
      {
        id: 'vfx-post-production',
        title: 'VFX AND POST PRODUCTION',
        image: '/media/services/vfx_post_production.jpg',
        description:
          'Complete post-production finishing including seamless CGI compositing, cleanups, screen replacements, dynamic DaVinci Resolve color grading, and broadcast sound mastering.',
        deliverables: [
          'Advanced CGI & Live-Action Compositing',
          'DaVinci Resolve Color Grading',
          'Green Screen & Wire Removal Cleanups',
          'Cinematic Sound Design & 5.1 Mastering',
        ],
      },
    ],
  },
  work: {
    eyebrow: 'Our',
    title: 'WORK',
    categories: ['All', 'Automotive', 'Concerts', 'Racing', 'Commercials', 'Drones'],
    projects: [
      {
        id: 'the-valley-run',
        title: 'THE VALLEY RUN',
        stencilTitle: 'VALLEY RUN',
        category: 'High-Speed Drag Racing, FPV Drones & Trackside Cinematography',
        image: '/media/work/Valley.webp',
        client: 'The Valley Run Drag Racing',
        services: ['Automotive', 'Racing', 'Drones'],
        location: 'Aamby Valley Airfield, Lonavala',
        eventDate: 'Annual Motorsport Edition',
        description:
          'High-octane drag racing and automotive festival coverage featuring high-speed FPV drone tracking, precision trackside cinema cameras, and viral cinematic aftermovies.',
        highlights: [
          '160+ km/h Cinelifter FPV pursuit tracking down the quarter-mile airstrip',
          'Multi-camera RED & Sony FX6 trackside unit coverage',
          'Same-day social reels turnaround & full theatrical aftermovie',
        ],
        galleryImages: [
          '/media/work/Valley.webp',
          '/media/DSC02230.webp',
          '/media/VHP07150.webp',
          '/media/DJI_20241130130924_0004_D.webp',
        ],
        galleryVideos: [
          {
            id: 'tvr-vid-1',
            title: 'The Valley Run Official Aftermovie',
            url: '/videos/intro.webm',
            poster: '/media/work/Valley.webp',
          },
          {
            id: 'tvr-vid-2',
            title: 'FPV Strip Tracking Highlights',
            url: '/showreel.mp4',
            poster: '/media/DSC02230.webp',
          },
        ],
      },
      {
        id: 'fast-and-fabulous',
        title: 'FAST AND FABULOUS',
        stencilTitle: 'FAST & FAB',
        category: 'Exotic Supercar Convoy & Lifestyle Festival',
        image: '/media/work/fast_and_fabulous.jpg',
        client: 'Fast & Fabulous',
        services: ['Automotive', 'Drones'],
        location: 'Mumbai – Lonavala Expressway Corridor',
        eventDate: 'Winter Supercar Showcase',
        description:
          'Ultra-exclusive supercar rally and lifestyle automotive festival captured with car-to-car rolling rigs, high-altitude drone tracking, and cinematic aftermovies showcasing exotic horsepower.',
        highlights: [
          'Stabilized vehicle-mounted Hydra Alien car-to-car rolling cinematography',
          'Licensed aerial gimbal tracking across mountain ghats',
          'Curated paddock lifestyle photography & vertical social edits',
        ],
        galleryImages: [
          '/media/work/fast_and_fabulous.jpg',
          '/media/VHP07118.webp',
          '/media/VHP07253.webp',
          '/media/VHP07326.webp',
        ],
        galleryVideos: [
          {
            id: 'faf-vid-1',
            title: 'Supercar Convoy Lead Film',
            url: '/showreel.mp4',
            poster: '/media/work/fast_and_fabulous.jpg',
          },
          {
            id: 'faf-vid-2',
            title: 'Paddock & Rolling Rig Cuts',
            url: '/videos/intro.webm',
            poster: '/media/VHP07118.webp',
          },
        ],
      },
      {
        id: 'indian-supercross',
        title: 'INDIAN SUPERCROSS RACING LEAGUE',
        stencilTitle: 'ISRL',
        category: 'International Stadium Supercross Championship',
        image: '/media/work/supercross_racing.jpg',
        client: 'Indian Supercross Racing League (ISRL)',
        services: ['Racing', 'Drones', 'Live Events'],
        location: 'Pune & Ahmedabad Stadium Arenas',
        eventDate: 'Championship Season',
        description:
          "India's premier international stadium supercross dirt bike championship. Massive dirt jumps, floodlit stadium pyrotechnics, and high-speed FPV chasing riders mid-air.",
        highlights: [
          'Floodlit stadium night-shoot low-light cinema coverage',
          'Live FPV proximity dives over triple dirt jumps',
          'Broadcast highlight packages, rider promos & arena stills',
        ],
        galleryImages: [
          '/media/work/supercross_racing.jpg',
          '/media/services/fpv_drone.jpg',
          '/media/services/commercial_drone.jpg',
          '/media/IMG_8964.webp',
        ],
        galleryVideos: [
          {
            id: 'isrl-vid-1',
            title: 'Stadium Supercross FPV Chases',
            url: '/videos/intro.webm',
            poster: '/media/work/supercross_racing.jpg',
          },
        ],
      },
      {
        id: 'deccan-hill-run',
        title: 'DECCAN HILL RUN',
        stencilTitle: 'DECCAN RUN',
        category: 'Western Ghats Mountain Marathon & Hill Sprint',
        image: '/media/work/deccan_hill_run.jpg',
        client: 'Deccan Hill Run',
        services: ['Racing', 'Drones', 'Live Events'],
        location: 'Western Ghats, Maharashtra',
        eventDate: 'Monsoon Trail Edition',
        description:
          'Iconic mountain marathon winding through the misty ghats of the Western Ghats. Sweeping high-altitude drone perspectives, athlete tracking, and inspirational cinematic recap films.',
        highlights: [
          'Dawn aerial vistas through high-altitude Western Ghats mist',
          'Mobile gimbal units following lead marathon packs along hairpins',
          'Atmospheric Sound Design & documentary-style event recap',
        ],
        galleryImages: [
          '/media/work/deccan_hill_run.jpg',
          '/media/DJI_20241130130924_0004_D.webp',
          '/media/IMG_8964.webp',
          '/media/Group.webp',
        ],
        galleryVideos: [
          {
            id: 'dhr-vid-1',
            title: 'Western Ghats Event Film',
            url: '/showreel.mp4',
            poster: '/media/work/deccan_hill_run.jpg',
          },
        ],
      },
      {
        id: 'automotive-commercials',
        title: 'AUTOMOTIVE COMMERCIALS (BRIXTON & TURTLE WAX)',
        stencilTitle: 'COMMERCIALS',
        category: 'Brixton Motorcycles & Turtle Wax Studio Commercials',
        image: '/media/work/automotive_commercials.jpg',
        client: 'Brixton Motorcycles & Turtle Wax',
        services: ['Commercials', 'Automotive'],
        location: 'Mumbai & Kolhapur Production Stages',
        eventDate: 'Commercial Campaign Series',
        description:
          'Bespoke brand commercial campaigns for Brixton Motorcycles and Turtle Wax detailing. Precision studio lighting, dynamic rolling shots, macro liquid physics, and theatrical color grading.',
        highlights: [
          'Macro high-speed commercial cinematography at 120fps',
          'Precision RGBWW studio lighting & ACES DaVinci color pipeline',
          'Multi-aspect ratio TVC + digital launch ad suite',
        ],
        galleryImages: [
          '/media/work/automotive_commercials.jpg',
          '/media/services/cinematography.jpg',
          '/media/services/photography.jpg',
          '/media/IMG_9917.JPG.webp',
        ],
        galleryVideos: [
          {
            id: 'ac-vid-1',
            title: 'Commercial Showreel Edit',
            url: '/videos/intro.webm',
            poster: '/media/work/automotive_commercials.jpg',
          },
        ],
      },
      {
        id: 'concerts',
        title: 'CONCERTS & MUSIC FESTIVALS',
        stencilTitle: 'CONCERTS',
        category: 'Hello Seoul • Lollapalooza • Sunburn Kop • Bryan Adams (Goa & Hyd)',
        image: '/media/work/Sunburn.webp',
        client: 'Global Concert Tours & Festival Promoters',
        services: ['Concerts', 'Live Events', 'Drones'],
        location: 'Mumbai, Goa, Hyderabad & Kolhapur',
        eventDate: '2025 – 2026 Live Tour Calendar',
        description:
          'Mega-scale live concert coverage across Asia and India: Bryan Adams India Tour (Goa & Hyderabad), Lollapalooza Mumbai, Sunburn Festival, and Hello Seoul K-Pop Festival. Multi-cam broadcast, drone fly-overs, and electrifying aftermovies.',
        highlights: [
          'Multi-cam festival stage & crowd energy capture across 40,000+ attendees',
          'Aerial pyrotechnic fly-overs and artist green-room EPK coverage',
          'Real-time social cutdowns delivered during live tour dates',
        ],
        galleryImages: [
          '/media/work/Sunburn.webp',
          '/media/work/Lollapalooza_2k25.webp',
          '/media/services/event_management.jpg',
          '/media/services/videography.jpg',
        ],
        galleryVideos: [
          {
            id: 'con-vid-1',
            title: 'Festival & Live Tour Aftermovie',
            url: '/videos/intro.webm',
            poster: '/media/work/Sunburn.webp',
          },
          {
            id: 'con-vid-2',
            title: 'Stage & Crowd Aerial Reel',
            url: '/showreel.mp4',
            poster: '/media/work/Lollapalooza_2k25.webp',
          },
        ],
      },
    ],
  },
  about: {
    eyebrow: 'About Us',
    title: 'Real craft. Real people.',
    description:
      'From humble beginnings to a full-service creative powerhouse, Cinecraft Media is a nimble 360° agency with the ability to work across the whole campaign, or to focus on specific deliverables.',
    teamImage: '/media/Group.webp',
    badgeTitle: 'ONE TEAM. FROM DAY ONE.',
    badgeDescription:
      'Embedded alongside directors, producers, and showrunners on the world’s biggest titles.',
    bulletPoints: [
      { title: 'Cinema Rigging', description: 'Custom vehicles, technocranes, and cable cams.' },
      { title: 'Elite Optics', description: 'Anamorphic, master primes, and cine glass.' },
      { title: 'Color Pipeline', description: 'DaVinci Resolve ACES calibrated workflow.' },
    ],
    values: [
      {
        id: 'why',
        title: 'Why Cinecraft',
        subtitle: 'From a single deliverable to 360°',
        description:
          'Whether we’re handling a single part of your campaign or the full 360°, we bring the expertise to make it work as one coherent whole. No friction between departments, no mismatched aesthetics—just unified creative execution.',
      },
      {
        id: 'collaborative',
        title: 'We’re collaborative',
        subtitle: 'Championing talent everywhere',
        description:
          'We invest in people. We back the teams and creatives we work with, championing talent wherever we find it and embracing ideas, no matter how wild. We believe the best work happens when everyone in the room has a voice.',
      },
      {
        id: 'honest',
        title: 'We’re upfront & honest',
        subtitle: 'Clear, transparent communication',
        description:
          'Having sat on the client side, we understand the value of transparency. Expect honest quotes, straightforward conversations, and an uncompromising focus on delivering actual value in everything we create.',
      },
      {
        id: 'passion',
        title: 'We love what we do',
        subtitle: 'Energy counts on every shoot',
        description:
          'Energy counts. We bring a positive and enthusiastic presence to every shoot, taking pride in the safe, creative, and inspiring environments we create for cast, directors, and crew alike.',
      },
    ],
  },
  studios: {
    title: 'Campaigns, events and content for brands and creatives that want to shape culture.',
    subtitle:
      'Through CineCraft Media, we bring the same relentless production craft and creative agility to commercial campaigns, music drops, and high-profile brand activations. Built around collaboration, executed by masters.',
    ctaText: 'Get in Touch',
    ctaLink: '#footer',
    image: 'media/IMG_9917.JPG.webp',
  },
  footer: {
    calloutThumbnail: '/media/Group.webp',
    calloutPrefix: 'GOT A PRODUCTION COMING UP? LET’S DO SOMETHING ',
    calloutScript: 'great',
    calloutSuffix: ' TOGETHER.',
    calloutBtnText: 'Get in touch',
    whatsappNumber: '919370466245',
    whatsappPrefill:
      'Hello Cinecraft Media! I would like to get in touch and discuss an upcoming project with you.',
    tagline:
      '360° creative agency for TV & entertainment. Key art, social campaigns, EPKs & unit photography. One team, from day one.',
    locationTitle: 'Kolhapur',
    contactEmail: 'contact@cinecraftmedia.in',
    contactPhone: '+91 93704 66245',
    address: 'Kolhapur, Maharashtra, India',
    copyrightText: 'All rights reserved',
    quickLinks: [
      { id: 'ql-1', label: 'Work & Portfolio', href: '#featured-projects' },
      { id: 'ql-2', label: 'Services', href: '#services-stack' },
      { id: 'ql-3', label: 'About Us', href: '/about' },
      { id: 'ql-4', label: 'Why Cinecraft', href: '#why-lxl' },
      { id: 'ql-5', label: 'Get in Touch', href: '#footer' },
    ],
    socialLinks: [
      { id: 'soc-1', platform: 'Instagram', url: 'https://instagram.com' },
      { id: 'soc-2', platform: 'LinkedIn', url: 'https://linkedin.com' },
    ],
  },
  team: {
    eyebrow: 'MEET THE CREW',
    titleLine1: 'THE PEOPLE BEHIND',
    titleLine2: 'THE FRAME',
    subtitle: 'A passionate team of creators, storytellers and technical experts.',
    categories: ['All Crew', 'Direction', 'Production', 'Creative', 'Post-Production'],
    members: [
      { id: 'tm-1', name: 'Shivam Dombe', role: 'Director', department: 'Direction', bio: 'Leading creative direction and visual storytelling across commercial and live productions.', photoSource: 'profile', linkedEmail: 'shivamdombe1@gmail.com', visible: true },
      { id: 'tm-2', name: 'Aarav Mehta', role: 'Executive Creative Producer', department: 'Production', bio: 'Overseeing end-to-end production pipelines, schedules, and studio partnerships.', photoSource: 'profile', linkedEmail: 'aarav.mehta@cinecraftmedia.com', visible: true },
      { id: 'tm-3', name: 'Riya Kapoor', role: 'Director of Photography', department: 'Direction', bio: 'Crafting cinematic frames, aerial movement, and signature lighting setups.', photoSource: 'profile', linkedEmail: 'riya.kapoor@cinecraftmedia.com', visible: true },
      { id: 'tm-4', name: 'Kabir Deshmukh', role: 'Lead Colorist & VFX Supervisor', department: 'Post-Production', bio: 'Delivering ACES-calibrated color grades and seamless visual effects.', photoSource: 'profile', linkedEmail: 'kabir.deshmukh@cinecraftmedia.com', visible: true },
      { id: 'tm-5', name: 'Neha Sharma', role: 'People & Production Ops', department: 'Production', bio: 'Coordinating studio talent, call sheets, and crew operations.', photoSource: 'profile', linkedEmail: 'neha.sharma@cinecraftmedia.com', visible: true },
      { id: 'tm-6', name: 'Vikram Nair', role: 'FPV Pilot & Russian Arm Tech', department: 'Production', bio: 'Executing high-speed automotive tracking and dynamic drone cinematography.', photoSource: 'profile', linkedEmail: 'vikram.nair@cinecraftmedia.com', visible: true },
      { id: 'tm-7', name: 'Ananya Verma', role: 'Production Controller', department: 'Production', bio: 'Managing multi-city logistics, shoot budgeting, and commercial deliverables.', photoSource: 'profile', linkedEmail: 'ananya.verma@cinecraftmedia.com', visible: true },
      { id: 'tm-8', name: 'Siddharth Joshi', role: 'Motion Graphics Artist', department: 'Post-Production', bio: 'Designing broadcast graphics, 3D titles, and kinetic brand identities.', photoSource: 'profile', linkedEmail: 'siddharth.joshi@cinecraftmedia.com', visible: true },
      { id: 'tm-9', name: 'Tejas Choudhari', role: 'VFX Artist', department: 'Post-Production', bio: 'Compositing high-impact commercial shots and live event screens.', photoSource: 'admin', visible: true },
      { id: 'tm-10', name: 'Diya Kulkarni', role: 'Art Director', department: 'Creative', bio: 'Building visual concepts, set aesthetics, and campaign lookbooks.', photoSource: 'admin', visible: true },
      { id: 'tm-11', name: 'Kunal Jadhav', role: 'Camera Operator', department: 'Direction', bio: 'Precision handheld, gimbal, and multi-cam live coverage specialist.', photoSource: 'admin', visible: true },
      { id: 'tm-12', name: 'Rutuja Sawant', role: 'Creative Strategist', department: 'Creative', bio: 'Shaping narratives and social-first campaign extensions for brands.', photoSource: 'admin', visible: true },
    ],
  },
};

const CONTENT_STORAGE_KEY = 'ccm_public_site_content_v3';

// Deep merge persisted partial CMS sections with full structured defaults
export const mergePublicContent = (raw: any): PublicSiteContent => {
  if (!raw || typeof raw !== 'object') return DEFAULT_PUBLIC_SITE_CONTENT;
  const d = DEFAULT_PUBLIC_SITE_CONTENT;

  const rawEmail = typeof raw.footer?.contactEmail === 'string' ? raw.footer.contactEmail.trim() : '';
  const normalizedEmail =
    !rawEmail || /^(hello|contact|production)@cinecraftmedia\.com$/i.test(rawEmail)
      ? d.footer.contactEmail
      : rawEmail;

  const rawQuickLinks = Array.isArray(raw.footer?.quickLinks) ? raw.footer.quickLinks : d.footer.quickLinks;
  const normalizedQuickLinks = rawQuickLinks.map((q: any) => {
    if (q && (/cinecraft\s*studios|ccm\s*studios/i.test(q.label || '') || q.href === '#studios')) {
      return { ...q, label: 'Get in Touch', href: '#footer' };
    }
    if (q && /^why cinecraft$/i.test((q.label || '').trim()) && q.href === '#why-lxl') {
      return { ...q, label: 'About Us', href: '/about' };
    }
    return q;
  });

  const rawAbout = raw.about || {};
  const normalizedAboutEyebrow =
    !rawAbout.eyebrow || /^why cinecraft$/i.test(String(rawAbout.eyebrow).trim())
      ? d.about.eyebrow
      : rawAbout.eyebrow;
  const normalizedAboutTitle =
    !rawAbout.title || rawAbout.title === 'Where Visionary Stories Meet Relentless Craftsmanship'
      ? d.about.title
      : rawAbout.title;
  const normalizedAboutDesc =
    !rawAbout.description ||
    String(rawAbout.description).startsWith('We believe cinematography is more than just capturing footage')
      ? d.about.description
      : rawAbout.description;

  const rawStudios = raw.studios || {};
  const normalizedStudiosCta =
    !rawStudios.ctaText || /cinecraft\s*studios/i.test(rawStudios.ctaText)
      ? d.studios.ctaText
      : rawStudios.ctaText;
  const normalizedStudiosLink =
    !rawStudios.ctaLink || rawStudios.ctaLink === '#studios'
      ? d.studios.ctaLink
      : rawStudios.ctaLink;
  const normalizedStudiosSubtitle =
    typeof rawStudios.subtitle === 'string' && /through cinecraft studios/i.test(rawStudios.subtitle)
      ? rawStudios.subtitle.replace(/Through Cinecraft Studios/gi, 'Through CineCraft Media')
      : rawStudios.subtitle || d.studios.subtitle;

  const rawProjects = Array.isArray(raw.work?.projects) ? raw.work.projects : d.work.projects;
  const enrichedProjects: WorkProjectItem[] = rawProjects.map((proj: any) => {
    const defProj = d.work.projects.find((dp) => dp.id === proj.id);
    return {
      ...proj,
      location: proj.location || defProj?.location || 'India & Worldwide',
      eventDate: proj.eventDate || defProj?.eventDate || 'Featured Production',
      highlights: Array.isArray(proj.highlights) ? proj.highlights : defProj?.highlights || [],
      galleryImages: Array.isArray(proj.galleryImages)
        ? proj.galleryImages
        : defProj?.galleryImages || (proj.image ? [proj.image] : []),
      galleryVideos: Array.isArray(proj.galleryVideos)
        ? proj.galleryVideos
        : defProj?.galleryVideos || [],
    };
  });

  return {
    hero: {
      ...d.hero,
      ...(raw.hero || {}),
      slides: Array.isArray(raw.hero?.slides) && raw.hero.slides.length > 0 ? raw.hero.slides : d.hero.slides,
    },
    showreel: {
      ...d.showreel,
      ...(raw.showreel || {}),
    },
    services: {
      ...d.services,
      ...(raw.services || {}),
      items: Array.isArray(raw.services?.items) ? raw.services.items : d.services.items,
    },
    work: {
      ...d.work,
      ...(raw.work || {}),
      categories:
        Array.isArray(raw.work?.categories) && raw.work.categories.length > 0
          ? raw.work.categories
          : d.work.categories,
      projects: enrichedProjects,
    },
    about: {
      ...d.about,
      ...rawAbout,
      eyebrow: normalizedAboutEyebrow,
      title: normalizedAboutTitle,
      description: normalizedAboutDesc,
      bulletPoints: Array.isArray(rawAbout.bulletPoints) ? rawAbout.bulletPoints : d.about.bulletPoints,
      values: Array.isArray(rawAbout.values) ? rawAbout.values : d.about.values,
    },
    studios: {
      ...d.studios,
      ...rawStudios,
      subtitle: normalizedStudiosSubtitle,
      ctaText: normalizedStudiosCta,
      ctaLink: normalizedStudiosLink,
    },
    footer: {
      ...d.footer,
      ...(raw.footer || {}),
      contactEmail: normalizedEmail,
      quickLinks: normalizedQuickLinks,
      socialLinks: Array.isArray(raw.footer?.socialLinks) ? raw.footer.socialLinks : d.footer.socialLinks,
    },
    team: {
      ...d.team,
      ...(raw.team || {}),
      categories:
        Array.isArray(raw.team?.categories) && raw.team.categories.length > 0
          ? raw.team.categories
          : d.team.categories,
      members:
        Array.isArray(raw.team?.members) && raw.team.members.length > 0
          ? raw.team.members
          : d.team.members,
    },
  };
};

interface PublicContentContextType {
  content: PublicSiteContent;
  updateContent: (nextContent: PublicSiteContent, persistRemote?: boolean) => Promise<{ isLive: boolean }>;
  resetContentToDefaults: () => Promise<void>;
}

const PublicContentContext = createContext<PublicContentContextType | undefined>(undefined);

export const PublicContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<PublicSiteContent>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(CONTENT_STORAGE_KEY);
        if (cached) {
          return mergePublicContent(JSON.parse(cached));
        }
      } catch {}
    }
    return DEFAULT_PUBLIC_SITE_CONTENT;
  });

  // Load remote CMS content on mount & sync across browser tabs
  useEffect(() => {
    let mounted = true;
    async function loadRemote() {
      try {
        const res = await fetch(`${API_BASE}/v1/content`);
        if (res.ok) {
          const json = await res.json();
          const remoteSections = json?.data?.sections || json?.sections;
          if (mounted && remoteSections && (remoteSections.work || remoteSections.hero || remoteSections.footer)) {
            const merged = mergePublicContent(remoteSections);
            setContent(merged);
            localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(merged));
          }
        }
      } catch {}
    }
    loadRemote();

    const handleCustomEvent = (e: Event) => {
      const ce = e as CustomEvent<PublicSiteContent>;
      if (ce.detail) {
        setContent(mergePublicContent(ce.detail));
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === CONTENT_STORAGE_KEY && e.newValue) {
        try {
          setContent(mergePublicContent(JSON.parse(e.newValue)));
        } catch {}
      }
    };

    window.addEventListener('ccm_public_content_updated', handleCustomEvent);
    window.addEventListener('storage', handleStorage);
    return () => {
      mounted = false;
      window.removeEventListener('ccm_public_content_updated', handleCustomEvent);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const updateContent = useCallback(async (nextContent: PublicSiteContent, persistRemote = true) => {
    const merged = mergePublicContent(nextContent);
    setContent(merged);
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('ccm_public_content_updated', { detail: merged }));
    } catch {}

    if (persistRemote) {
      try {
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/admin/cms/content`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({ sections: merged }),
        });
        if (res.ok) {
          return { isLive: true };
        }
      } catch {}
    }
    return { isLive: false };
  }, []);

  const resetContentToDefaults = useCallback(async () => {
    await updateContent(DEFAULT_PUBLIC_SITE_CONTENT, true);
  }, [updateContent]);

  return (
    <PublicContentContext.Provider value={{ content, updateContent, resetContentToDefaults }}>
      {children}
    </PublicContentContext.Provider>
  );
};

export const useIsMobileViewport = (): boolean => {
  const getIsMobile = () => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= 768 || (window.innerWidth <= 920 && window.innerHeight > window.innerWidth);
  };

  const [isMobile, setIsMobile] = useState<boolean>(getIsMobile);

  useEffect(() => {
    const check = () => setIsMobile(getIsMobile());
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  return isMobile;
};

export const usePublicContent = (): PublicContentContextType => {
  const ctx = useContext(PublicContentContext);
  if (!ctx) {
    return {
      content: DEFAULT_PUBLIC_SITE_CONTENT,
      updateContent: async () => ({ isLive: false }),
      resetContentToDefaults: async () => {},
    };
  }
  return ctx;
};
