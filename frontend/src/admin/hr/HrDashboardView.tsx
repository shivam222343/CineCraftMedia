import React, { useState, useEffect, useRef } from 'react';
import type { AdminUser, AdminNotification } from '../types';
import type { HrmsStoreSnapshot } from '../hrTypes';
import { getAssetDisplayUrl } from '../api';
import { hrApi } from '../hrApi';
import { usePublicContent } from '../../context/PublicContentContext';
import {
  BannerPatternSvg,
  GiftBoxVector,
  InboxTrayVector,
  CelebrationConfettiIcon,
  CoreValuesHandsIcon,
  ReferralMegaphoneIcon,
  CalendarRibbonIcon,
  SprintTrophyVector,
  PulseThumbsVector,
  DockQuickIcon,
  EmptyResultState,
  OpenMoji,
} from './AdminVectors';

interface HrDashboardViewProps {
  currentUser: AdminUser;
  isAdmin: boolean;
  hrData: HrmsStoreSnapshot;
  notifications: AdminNotification[];
  onRefreshHr: () => Promise<void>;
  onNavigateTab: (tab: any) => void;
  onApprovePortalAccess: (idOrEmail: string, role?: 'member' | 'admin') => void;
  onRejectPortalAccess: (idOrEmail: string) => void;
}

const AVATAR_BG_CYCLE = ['#ff5121', '#055dff', '#7c3aed', '#d97706', '#e11d48', '#0284c7'];

const HEART_BURST_PARTICLES = [
  { tx: '-34px', ty: '-26px', rot: '-22deg', size: '10px', color: '#ef4444', delay: '0ms' },
  { tx: '-20px', ty: '-44px', rot: '-12deg', size: '13px', color: '#e11d48', delay: '25ms' },
  { tx: '-4px', ty: '-54px', rot: '8deg', size: '9px', color: '#f43f5e', delay: '50ms' },
  { tx: '16px', ty: '-48px', rot: '18deg', size: '12px', color: '#ef4444', delay: '15ms' },
  { tx: '36px', ty: '-30px', rot: '28deg', size: '10px', color: '#ff3b5c', delay: '35ms' },
  { tx: '44px', ty: '-14px', rot: '35deg', size: '8px', color: '#fb7185', delay: '60ms' },
  { tx: '-40px', ty: '-10px', rot: '-30deg', size: '8px', color: '#fb7185', delay: '45ms' },
  { tx: '8px', ty: '-32px', rot: '-8deg', size: '11px', color: '#e11d48', delay: '70ms' },
  { tx: '-14px', ty: '-24px', rot: '14deg', size: '9px', color: '#ff5121', delay: '40ms' },
];

const INITIAL_WIDGETS = {
  celebrations: true,
  coreValues: true,
  referrals: true,
  plannedLeaves: true,
  studioPulse: true,
  birthdayCard: true,
  inbox: true,
  calendar: true,
  leaveBalance: true,
};

export const HrDashboardView: React.FC<HrDashboardViewProps> = ({
  currentUser,
  isAdmin,
  hrData,
  notifications,
  onRefreshHr,
  onNavigateTab,
  onApprovePortalAccess,
  onRejectPortalAccess,
}) => {
  const { content } = usePublicContent();

  // Attendance CTA state
  const [clockedIn, setClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<string>('');
  const [lastPunchStr, setLastPunchStr] = useState<string>('18:00, Yesterday');
  const [workMode, setWorkMode] = useState<'Mumbai Studio HQ' | 'On-Set Shoot' | 'Remote WFH'>('Mumbai Studio HQ');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Clean HROne Left Accordions (mutually exclusive: opening one closes the others cleanly)
  type LeftAccordionTab = 'celebrations' | 'coreValues' | 'referrals' | 'plannedLeaves' | 'studioPulse';
  const [openLeftTab, setOpenLeftTab] = useState<LeftAccordionTab | null>('studioPulse');
  const toggleLeftTab = (tab: LeftAccordionTab) =>
    setOpenLeftTab((prev) => (prev === tab ? null : tab));
  const [wishedIds, setWishedIds] = useState<Record<string, boolean>>({});

  // Popover Menus & Customize Widget Preferences (HROne Menu Models)
  const [showCustomizeMenu, setShowCustomizeMenu] = useState(false);
  const [widgets, setWidgets] = useState(INITIAL_WIDGETS);
  const [showFeedFilterMenu, setShowFeedFilterMenu] = useState(false);
  const [openPostMenuId, setOpenPostMenuId] = useState<string | null>(null);
  const customizePopoverRef = useRef<HTMLDivElement>(null);
  const feedFilterPopoverRef = useRef<HTMLDivElement>(null);
  const postMenuPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showCustomizeMenu && !showFeedFilterMenu && openPostMenuId === null) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (showCustomizeMenu && customizePopoverRef.current && !customizePopoverRef.current.contains(target)) {
        setShowCustomizeMenu(false);
      }
      if (showFeedFilterMenu && feedFilterPopoverRef.current && !feedFilterPopoverRef.current.contains(target)) {
        setShowFeedFilterMenu(false);
      }
      if (openPostMenuId !== null && postMenuPopoverRef.current && !postMenuPopoverRef.current.contains(target)) {
        setOpenPostMenuId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCustomizeMenu(false);
        setShowFeedFilterMenu(false);
        setOpenPostMenuId(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showCustomizeMenu, showFeedFilterMenu, openPostMenuId]);
  const [featuredAcknowledged, setFeaturedAcknowledged] = useState(false);
  const [featuredExpanded, setFeaturedExpanded] = useState(false);
  const [featuredCommentsOpen, setFeaturedCommentsOpen] = useState(false);
  const likesStorageKey = `ccm_feed_likes_${(currentUser.email || 'user').toLowerCase().trim()}`;
  const myEmailLower = (currentUser.email || '').toLowerCase().trim();
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(likesStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [likeDeltas, setLikeDeltas] = useState<Record<string, number>>({});
  const [heartBursts, setHeartBursts] = useState<Record<string, number>>({});

  // Sync server-persisted likedBy state into local likedPosts when announcements update
  useEffect(() => {
    if (!myEmailLower) return;
    setLikedPosts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const ann of hrData.announcements) {
        if (Array.isArray(ann.likedBy) && likeDeltas[ann.id] === undefined) {
          const serverLiked = ann.likedBy.some((e) => (e || '').toLowerCase().trim() === myEmailLower);
          if (Boolean(prev[ann.id]) !== serverLiked) {
            next[ann.id] = serverLiked;
            changed = true;
          }
        }
      }
      if (changed) {
        try {
          localStorage.setItem(likesStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      }
      return prev;
    });
  }, [hrData.announcements, myEmailLower, likesStorageKey, likeDeltas]);

  // Center Feed Composer & Filters
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<'announcement' | 'kudos'>('kudos');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [kudosTarget, setKudosTarget] = useState(hrData.employees[0]?.fullName || '');
  const [kudosBadge, setKudosBadge] = useState('Craft Excellence');
  const [selectedBadgeUrl, setSelectedBadgeUrl] = useState('/media/vectorImages/badges/CraftExcellence.png');
  const [showBadgeManager, setShowBadgeManager] = useState(false);
  const [newBadgeTitle, setNewBadgeTitle] = useState('');
  const [uploadingBadge, setUploadingBadge] = useState(false);
  const [selectedFeedImage, setSelectedFeedImage] = useState('');
  const [postFeatured, setPostFeatured] = useState(false);
  const [showImageManager, setShowImageManager] = useState(false);
  const [newImgTitle, setNewImgTitle] = useState('');
  const [newImgUrl, setNewImgUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedFilter, setFeedFilter] = useState<'all' | 'featured' | 'kudos' | 'announcement'>('all');
  const [isPosting, setIsPosting] = useState(false);
  const [cheeredPostId, setCheeredPostId] = useState<string | null>(null);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [postComments, setPostComments] = useState<Record<string, Array<{ author: string; text: string }>>>({});

  // Right Widgets State
  const [showBirthdayAlert, setShowBirthdayAlert] = useState(true);
  const [inboxExpanded, setInboxExpanded] = useState(false);
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || window.innerWidth < 1181 || e.deltaY === 0) return;
      const target = e.target as HTMLElement | null;
      const colEl = target?.closest('.hr-independent-col') as HTMLElement | null;
      if (!colEl) return;
      const pageBody = gridEl.closest('.adm-content-body') as HTMLElement | null;
      if (!pageBody) return;

      const maxPageScroll = Math.max(0, pageBody.scrollHeight - pageBody.clientHeight);
      const heroHideTarget = Math.min(Math.max(0, gridEl.offsetTop - 16), maxPageScroll);
      const colNaturalBottom = gridEl.offsetTop + colEl.scrollHeight + 12;
      const neededPageScrollForCol = Math.max(0, Math.min(heroHideTarget, colNaturalBottom - pageBody.clientHeight));

      if (e.deltaY > 0) {
        // Scroll the Hero Banner only if THIS specific column needs more vertical room
        if (pageBody.scrollTop < neededPageScrollForCol - 1) {
          e.preventDefault();
          const prev = pageBody.scrollTop;
          const next = Math.min(neededPageScrollForCol, prev + e.deltaY);
          pageBody.scrollTop = next;
          const leftover = e.deltaY - (next - prev);
          if (leftover > 0 && colEl.scrollHeight > colEl.clientHeight) {
            colEl.scrollTop += leftover;
          }
          return;
        }
        // Prevent short columns from leaking wheel scroll up to the whole page
        e.preventDefault();
        if (colEl.scrollHeight > colEl.clientHeight) {
          colEl.scrollTop += e.deltaY;
        }
      } else if (e.deltaY < 0) {
        e.preventDefault();
        if (colEl.scrollTop > 0) {
          const prevCol = colEl.scrollTop;
          const nextCol = Math.max(0, prevCol + e.deltaY);
          colEl.scrollTop = nextCol;
          const leftover = e.deltaY - (nextCol - prevCol);
          if (leftover < 0 && pageBody.scrollTop > 0) {
            pageBody.scrollTop = Math.max(0, pageBody.scrollTop + leftover);
          }
        } else if (pageBody.scrollTop > 0) {
          pageBody.scrollTop = Math.max(0, pageBody.scrollTop + e.deltaY);
        }
      }
    };

    gridEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => gridEl.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    if (!clockedIn) return;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [clockedIn]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 1800);
  };

  const formatTimer = (sec: number) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const handleClockToggle = async () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const adminEmp =
      hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      hrData.employees[0];

    if (!clockedIn) {
      setClockedIn(true);
      setClockInTime(nowTime);
      setLastPunchStr(`${nowTime}, Today`);
      setElapsedSeconds(0);
      if (adminEmp) {
        await hrApi.markAttendance({
          employeeId: adminEmp.id,
          employeeName: currentUser.name || adminEmp.fullName,
          employeeCode: adminEmp.employeeCode,
          department: adminEmp.department,
          clockIn: nowTime,
          status: workMode === 'On-Set Shoot' ? 'On-Set' : workMode === 'Remote WFH' ? 'WFH' : 'Present',
          location: workMode,
          shiftName: adminEmp.shiftName,
        });
        await onRefreshHr();
      }
      showToast(`Attendance marked at ${nowTime}`);
    } else {
      setClockedIn(false);
      setLastPunchStr(`${nowTime}, Out`);
      if (adminEmp) {
        await hrApi.markAttendance({
          employeeId: adminEmp.id,
          employeeName: currentUser.name || adminEmp.fullName,
          employeeCode: adminEmp.employeeCode,
          department: adminEmp.department,
          clockIn: clockInTime || '09:30 AM',
          clockOut: nowTime,
          workHours: Number((Math.max(1, elapsedSeconds) / 3600).toFixed(2)),
          status: workMode === 'On-Set Shoot' ? 'On-Set' : workMode === 'Remote WFH' ? 'WFH' : 'Present',
          location: workMode,
        });
        await onRefreshHr();
      }
      showToast(`Clocked out at ${nowTime}`);
    }
  };

  // Live HR Data Slices
  const activeEmployees = hrData.employees.filter((e) => e.status !== 'Separated');
  const myEmp =
    hrData.employees.find((e) => e.email.toLowerCase() === currentUser.email.toLowerCase()) ||
    hrData.employees[0];
  const pendingLeaves = hrData.leaves.filter((l) => l.status === 'Pending' && (isAdmin || l.employeeId === myEmp?.id));
  const approvedLeaves = hrData.leaves.filter((l) => l.status === 'Approved');
  const pendingRegs = hrData.attendance.filter(
    (a) => a.regularizationRequest?.status === 'Pending' && (isAdmin || a.employeeId === myEmp?.id)
  );
  const pendingExpenses = hrData.expenses.filter(
    (e) => e.status === 'Pending' && (isAdmin || e.employeeId === myEmp?.id)
  );
  const pendingPortalReqs = isAdmin
    ? notifications.filter((n) => n.type === 'access_request' && n.status === 'pending')
    : [];
  const totalInboxPending =
    pendingLeaves.length + pendingRegs.length + pendingExpenses.length + pendingPortalReqs.length;
  const openJobs = hrData.jobs.filter((j) => j.status === 'Open');
  const coreValues = content.about?.values || [];
  const leaveBal = myEmp?.leaveBalances || { earned: 18, casual: 6, sick: 8 };

  const feedImages =
    hrData.feedImages && hrData.feedImages.length > 0
      ? hrData.feedImages
      : [
          {
            id: 'feed-img-website-design',
            title: 'Website Design',
            url: '/media/vectorImages/WebsiteDesign.png',
            category: 'Featured Art',
            isDefault: true,
          },
          {
            id: 'feed-img-website-design-2',
            title: 'Website Design 2',
            url: '/media/vectorImages/WebsiteDesign2.png',
            category: 'Featured Art',
            isDefault: true,
          },
        ];

  const badgesList =
    hrData.badges && hrData.badges.length > 0
      ? hrData.badges
      : [
          {
            id: 'badge-craft-excellence',
            title: 'Craft Excellence',
            url: '/media/vectorImages/badges/CraftExcellence.png',
            addedBy: 'Admin',
            isDefault: true,
          },
        ];

  const featuredPostRecord = hrData.announcements.find((a) => a.id === 'featured');
  const featuredWithImage = hrData.announcements.find((a) => a.id !== 'featured' && (a.featured || a.pinned) && a.imageUrl);
  const activeFeaturedArtwork =
    featuredWithImage?.imageUrl || feedImages[0]?.url || '/media/vectorImages/WebsiteDesign.png';

  const visibleFeed = hrData.announcements.filter((p) => {
    if (p.id === 'featured') return false;
    if (feedFilter === 'all') return true;
    if (feedFilter === 'featured') return Boolean(p.featured || p.imageUrl || p.pinned);
    return p.type === feedFilter;
  });

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim()) return;
    setIsPosting(true);
    const chosenBadge = badgesList.find((b) => b.url === selectedBadgeUrl);
    await hrApi.createAnnouncement({
      type: postType,
      title:
        postTitle.trim() ||
        (postType === 'kudos' ? `${chosenBadge?.title || kudosBadge} for ${kudosTarget}` : 'Studio Update'),
      content: postContent.trim(),
      authorName: currentUser.name || 'Team Member',
      authorEmail: currentUser.email || '',
      authorAvatar: currentUser.avatar || '',
      authorRole: isAdmin ? 'Administration' : currentUser.designation || myEmp?.designation || 'Studio Member',
      targetEmployeeName: postType === 'kudos' ? kudosTarget : '',
      badge: chosenBadge?.title || (postType === 'kudos' ? kudosBadge : 'ANNOUNCEMENT'),
      badgeImageUrl: selectedBadgeUrl || (postType === 'kudos' ? badgesList[0]?.url || '' : ''),
      pinned: postType === 'announcement' && isAdmin,
      imageUrl: selectedFeedImage,
      featured: postFeatured || Boolean(selectedFeedImage),
    });
    await onRefreshHr();
    setPostTitle('');
    setPostContent('');
    setSelectedFeedImage('');
    setPostFeatured(false);
    setComposerOpen(false);
    setIsPosting(false);
    showToast(postType === 'kudos' ? `Badge sent to ${kudosTarget}` : 'Posted to Feed');
  };

  const handleUploadBadgeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isAdmin) return;
    setUploadingBadge(true);
    const res = await hrApi.uploadBadge(file, newBadgeTitle.trim() || file.name.replace(/\.[^.]+$/, ''));
    setUploadingBadge(false);
    e.target.value = '';
    if (res.ok && res.data) {
      setSelectedBadgeUrl(res.data.url);
      setKudosBadge(res.data.title);
      setNewBadgeTitle('');
      await onRefreshHr();
      showToast('Badge uploaded & ready for members');
    } else {
      showToast(res.message || 'Badge upload failed');
    }
  };

  const handleAddGalleryUrl = async () => {
    if (!newImgUrl.trim() || !isAdmin) return;
    const created = await hrApi.addFeedImage({
      title: newImgTitle.trim() || 'Studio Visual',
      url: newImgUrl.trim(),
      category: 'Featured Art',
    });
    setSelectedFeedImage(created.url);
    setNewImgTitle('');
    setNewImgUrl('');
    await onRefreshHr();
    showToast('Feed image added to member gallery');
  };

  const handleUploadGalleryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isAdmin) return;
    setUploadingImage(true);
    const res = await hrApi.uploadFeedImage(file, newImgTitle.trim() || file.name.replace(/\.[^.]+$/, ''));
    setUploadingImage(false);
    e.target.value = '';
    if (res.ok && res.data) {
      setSelectedFeedImage(res.data.url);
      setNewImgTitle('');
      await onRefreshHr();
      showToast('Uploaded image added to feed gallery');
    } else {
      showToast(res.message || 'Image upload failed');
    }
  };

  const togglePostLike = (postId: string, syncBackend: boolean) => {
    const wasLiked = Boolean(likedPosts[postId]);
    const nextLiked = !wasLiked;
    const updatedLikes = { ...likedPosts, [postId]: nextLiked };
    setLikedPosts(updatedLikes);
    try {
      localStorage.setItem(likesStorageKey, JSON.stringify(updatedLikes));
    } catch {}

    setLikeDeltas((prev) => ({
      ...prev,
      [postId]: (prev[postId] || 0) + (nextLiked ? 1 : -1),
    }));

    setCheeredPostId(postId);
    setTimeout(() => setCheeredPostId((curr) => (curr === postId ? null : curr)), 350);

    if (nextLiked) {
      const burstId = Date.now();
      setHeartBursts((prev) => ({ ...prev, [postId]: burstId }));
      setTimeout(() => {
        setHeartBursts((prev) => {
          if (prev[postId] !== burstId) return prev;
          const next = { ...prev };
          delete next[postId];
          return next;
        });
      }, 780);
    }

    if (syncBackend) {
      // Optimistic frontend state stays red immediately; sync server in background for realtime broadcast to other users
      void hrApi
        .interactAnnouncement(postId, nextLiked ? 'like' : 'unlike')
        .then((updated) => {
          if (updated) {
            setLikeDeltas((prev) => {
              if (!(postId in prev)) return prev;
              const next = { ...prev };
              delete next[postId];
              return next;
            });
          }
        })
        .catch(() => {});
    }
  };

  const renderHeartBurst = (postId: string) => {
    const burstKey = heartBursts[postId];
    if (!burstKey) return null;
    return (
      <span key={burstKey} className="hr-hearts-burst" aria-hidden="true">
        {HEART_BURST_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="hr-heart-particle"
            style={
              {
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
                '--h-size': p.size,
                '--h-color': p.color,
                '--h-delay': p.delay,
              } as React.CSSProperties
            }
          >
            <OpenMoji hex="2764" size={parseInt(p.size, 10) + 2} />
          </span>
        ))}
      </span>
    );
  };

  const handleAddComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const txt = (commentInputs[postId] || '').trim();
    if (!txt) return;
    const authorName = currentUser.name || 'Team Member';
    setPostComments((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] || []), { author: authorName, text: txt }],
    }));
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));

    void hrApi
      .interactAnnouncement(postId, 'comment', undefined, {
        text: txt,
        author: authorName,
        authorEmail: currentUser.email || '',
        authorAvatar: currentUser.avatar || '',
      })
      .then((updated) => {
        if (updated && Array.isArray(updated.comments)) {
          setPostComments((prev) => {
            if (!(postId in prev)) return prev;
            const next = { ...prev };
            delete next[postId];
            return next;
          });
        }
      })
      .catch(() => {});
  };

  const getMergedComments = (postId: string, serverComments?: Array<{ author: string; text: string }>) => {
    const srv = Array.isArray(serverComments) ? serverComments : [];
    const loc = postComments[postId] || [];
    if (loc.length === 0) return srv;
    const seen = new Set(srv.map((c) => `${c.author}::${c.text}`));
    const pending = loc.filter((c) => !seen.has(`${c.author}::${c.text}`));
    return [...srv, ...pending];
  };

  // Interactive Monthly Calendar Data Builder
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const now = new Date();

  const calendarCells: Array<{
    day: number;
    muted?: boolean;
    tone: 'today' | 'present' | 'leave' | 'absent' | 'holiday' | 'normal';
  }> = [];

  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    calendarCells.push({ day: prevMonthDays - i, muted: true, tone: 'normal' });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = year === now.getFullYear() && month === now.getMonth() && d === now.getDate();
    const dateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dow = new Date(year, month, d).getDay();
    const hasHoliday = hrData.holidays.some((h) => h.date === dateIso);
    const hasLeave = approvedLeaves.some((l) => dateIso >= l.fromDate && dateIso <= l.toDate);
    const hasAtt = hrData.attendance.some((a) => a.date === dateIso);

    let tone: 'today' | 'present' | 'leave' | 'absent' | 'holiday' | 'normal' = 'normal';
    if (isToday) tone = 'today';
    else if (hasHoliday || dow === 0) tone = 'holiday';
    else if (hasLeave) tone = 'leave';
    else if (hasAtt || (year <= now.getFullYear() && month === now.getMonth() && d < now.getDate() && dow !== 6)) {
      tone = d === 24 ? 'absent' : 'present';
    }
    calendarCells.push({ day: d, tone });
  }
  const rem = calendarCells.length % 7;
  if (rem > 0) {
    for (let i = 1; i <= 7 - rem; i++) {
      calendarCells.push({ day: i, muted: true, tone: 'normal' });
    }
  }

  const firstName = (currentUser.name || 'Admin').split(' ')[0];
  const heroAuthor = activeEmployees[0] || {
    fullName: 'Aarav Mehta',
    designation: 'Creative Producer',
    department: 'Production',
    avatarColor: '#7c3aed',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* 1. CLEAN HRONE TEXTURED HERO BANNER */}
      <div className="hr-hero-banner">
        <BannerPatternSvg />

        <div className="hr-hero-left">
          <h2 className="hr-hero-greeting">Hello, {firstName} !</h2>
          <p className="hr-hero-subtitle" style={{ marginBottom: 0 }}>
            Hope you are having a great day
          </p>
        </div>

        <div className="hr-hero-right">
          <div className="hr-hero-date">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </div>

          <div className="hr-hero-cta-row">
            <button
              type="button"
              className={`hr-hero-cta-btn ${clockedIn ? 'clocked' : ''}`}
              onClick={handleClockToggle}
            >
              {clockedIn ? `Clock Out (${formatTimer(elapsedSeconds)})` : 'Mark attendance'}
            </button>
          </div>

          <div className="hr-hero-last-punch">Last punch- {lastPunchStr}</div>
        </div>
      </div>

      {/* 2. OVERLAPPING FLOATING QUICK-ACTION DOCK + RIGHT CUSTOMIZE MENU */}
      <div className="hr-floating-dock-wrap">
        <div className="hr-floating-dock">
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'announcement' ? 'active' : ''}`}
            onClick={() => {
              setPostType('announcement');
              setSelectedBadgeUrl('');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="post" />
            <span>Post</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'kudos' && kudosBadge === 'MAKING WORK FUN' ? 'active' : ''}`}
            onClick={() => {
              setPostType('kudos');
              setKudosBadge(badgesList[0]?.title || 'Craft Excellence');
              if (!selectedBadgeUrl) setSelectedBadgeUrl(badgesList[0]?.url || '');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="badge" />
            <span>Badge</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className={`hr-dock-btn ${composerOpen && postType === 'kudos' && kudosBadge === 'TEAM PLAYER' ? 'active' : ''}`}
            onClick={() => {
              setPostType('kudos');
              setKudosBadge('TEAM PLAYER');
              if (!selectedBadgeUrl) setSelectedBadgeUrl(badgesList[0]?.url || '');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="reward" />
            <span>Reward</span>
          </button>
          <div className="hr-dock-divider" />
          <button
            type="button"
            className="hr-dock-btn"
            onClick={() => {
              setPostType('kudos');
              setKudosBadge('CINEMA CRAFT PRO');
              if (!selectedBadgeUrl) setSelectedBadgeUrl(badgesList[0]?.url || '');
              setComposerOpen(true);
            }}
          >
            <DockQuickIcon kind="endorse" />
            <span>Endorse</span>
          </button>
          {isAdmin && (
            <>
              <div className="hr-dock-divider" />
              <button
                type="button"
                className="hr-dock-btn"
                onClick={() => onNavigateTab('site-hero')}
              >
                <DockQuickIcon kind="cms" />
                <span>CMS</span>
              </button>
            </>
          )}
        </div>

        {/* HROne Customize Menu Button */}
        <div ref={customizePopoverRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="hr-customize-btn"
            onClick={() => setShowCustomizeMenu((v) => !v)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            <span>Customize</span>
          </button>

          {showCustomizeMenu && (
            <div className="hr-menu-popover" style={{ minWidth: '220px' }}>
              <div style={{ padding: '6px 10px', fontSize: '11px', fontWeight: 600, color: 'var(--adm-text-muted)' }}>
                Work Location &amp; Widgets
              </div>
              <div style={{ display: 'flex', gap: '4px', padding: '4px 6px 8px', flexWrap: 'wrap' }}>
                {(['Mumbai Studio HQ', 'On-Set Shoot', 'Remote WFH'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`hr-top-mode-pill ${workMode === m ? 'active' : ''}`}
                    style={{ fontSize: '11px', padding: '3px 8px' }}
                    onClick={() => setWorkMode(m)}
                  >
                    {m.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div style={{ height: '1px', background: 'var(--adm-border)', margin: '4px 0' }} />
              {(
                [
                  ['celebrations', "Today's Celebration"],
                  ['coreValues', 'Core values'],
                  ['referrals', 'Referrals / IJP'],
                  ['plannedLeaves', 'Team planned leaves'],
                  ['studioPulse', 'Studio Pulse'],
                  ['calendar', 'Calendar'],
                  ['leaveBalance', 'Leave Balance'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="hr-menu-item"
                  onClick={() => setWidgets((prev) => ({ ...prev, [key]: !prev[key] }))}
                >
                  <span>{label}</span>
                  <span style={{ color: widgets[key] ? '#ff5121' : 'var(--adm-text-subtle)', fontWeight: 600 }}>
                    {widgets[key] ? 'On' : 'Off'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {toastMsg && <div className="hr-toast-banner">✓ {toastMsg}</div>}

      {/* 3. CLEAN 3-COLUMN HRONE LAYOUT (INDEPENDENT SCROLLING COLUMNS ON DESKTOP) */}
      <div ref={gridRef} className="hr-three-col-grid">
        {/* LEFT COLUMN: COLLAPSIBLE MINIMAL HIGHLIGHTS (ONE OPEN AT A TIME) */}
        <div className="hr-col-stack hr-independent-col">
          {/* Today's Celebration */}
          {widgets.celebrations && (
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleLeftTab('celebrations')}
              >
                <div className="hr-widget-head-left">
                  <CelebrationConfettiIcon size={36} />
                  <div>
                    <div className="hr-widget-title">Today&apos;s Celebration</div>
                    <div className="hr-widget-sub">{Math.min(2, activeEmployees.length)} celebrations</div>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--adm-text-muted)"
                  strokeWidth="2"
                  style={{ transform: openLeftTab === 'celebrations' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>

              {openLeftTab === 'celebrations' && (
                <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--adm-border)', paddingTop: '12px' }}>
                  {activeEmployees.slice(0, 2).map((emp, idx) => {
                    const isWished = Boolean(wishedIds[emp.id]);
                    return (
                      <div key={emp.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                          <div
                            className="hr-avatar-circle"
                            style={{ background: AVATAR_BG_CYCLE[idx % AVATAR_BG_CYCLE.length], width: '28px', height: '28px', fontSize: '11px', overflow: 'hidden' }}
                          >
                            {emp.avatarUrl ? (
                              <img src={getAssetDisplayUrl(emp.avatarUrl)} alt={emp.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              emp.firstName[0]
                            )}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', lineHeight: 1.3 }}>
                            <strong style={{ color: 'var(--adm-text)', fontWeight: 600 }}>{emp.fullName}</strong>
                            <div>{idx === 0 ? 'Birthday today' : 'Work anniversary'}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="hr-wish-btn"
                          onClick={() => {
                            setWishedIds((prev) => ({ ...prev, [emp.id]: true }));
                            showToast(`Wished ${emp.fullName}`);
                          }}
                        >
                          {isWished ? 'Wished' : 'Wish'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Core values */}
          {widgets.coreValues && (
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleLeftTab('coreValues')}
              >
                <div className="hr-widget-head-left">
                  <CoreValuesHandsIcon size={36} />
                  <div>
                    <div className="hr-widget-title">Core values</div>
                    <div className="hr-widget-sub">{coreValues.length} core values</div>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--adm-text-muted)"
                  strokeWidth="2"
                  style={{ transform: openLeftTab === 'coreValues' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>

              {openLeftTab === 'coreValues' && (
                <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--adm-border)', paddingTop: '12px' }}>
                  {coreValues.map((val, idx) => (
                    <div key={val.id || idx} style={{ fontSize: '12.5px', lineHeight: 1.4 }}>
                      <div style={{ fontWeight: 600, color: 'var(--adm-text)' }}>{val.title}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>{val.subtitle}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Referrals / IJP */}
          {widgets.referrals && (
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleLeftTab('referrals')}
              >
                <div className="hr-widget-head-left">
                  <ReferralMegaphoneIcon size={36} />
                  <div>
                    <div className="hr-widget-title">Referrals / IJP</div>
                    <div className="hr-widget-sub">{openJobs.length} referrals / IJP</div>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--adm-text-muted)"
                  strokeWidth="2"
                  style={{ transform: openLeftTab === 'referrals' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>

              {openLeftTab === 'referrals' && (
                <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--adm-border)', paddingTop: '12px' }}>
                  {openJobs.length === 0 ? (
                    <EmptyResultState compact title="No open referrals" subtitle="No active job postings right now." />
                  ) : (
                    openJobs.slice(0, 3).map((job) => (
                      <div key={job.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--adm-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {job.title}
                        </span>
                        <button
                          type="button"
                          className="hr-wish-btn"
                          onClick={() => onNavigateTab('performance')}
                        >
                          Refer
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Team planned leaves */}
          {widgets.plannedLeaves && (
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleLeftTab('plannedLeaves')}
              >
                <div className="hr-widget-head-left">
                  <CalendarRibbonIcon size={36} />
                  <div>
                    <div className="hr-widget-title">Team planned leaves</div>
                    <div className="hr-widget-sub">{approvedLeaves.length} members</div>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--adm-text-muted)"
                  strokeWidth="2"
                  style={{ transform: openLeftTab === 'plannedLeaves' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>

              {openLeftTab === 'plannedLeaves' && (
                <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--adm-border)', paddingTop: '12px' }}>
                  {approvedLeaves.length === 0 ? (
                    <EmptyResultState compact title="No planned leaves" subtitle="Everyone is currently on deck." />
                  ) : (
                    approvedLeaves.slice(0, 3).map((lv) => (
                      <div key={lv.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                        <span style={{ fontWeight: 500, color: 'var(--adm-text)' }}>{lv.employeeName}</span>
                        <span style={{ color: 'var(--adm-text-muted)' }}>{lv.fromDate}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Compact Studio Pulse Summary Card (Matches HROne bottom-left illustrated card) */}
          {widgets.studioPulse && (
            <div className="hr-card">
              <div
                className="hr-widget-head"
                style={{ cursor: 'pointer' }}
                onClick={() => toggleLeftTab('studioPulse')}
              >
                <div className="hr-widget-head-left">
                  <SprintTrophyVector size={30} />
                  <div>
                    <div className="hr-widget-title">Studio Shoot Pulse</div>
                    <div className="hr-widget-sub">
                      {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--adm-text-muted)"
                  strokeWidth="2"
                  style={{ transform: openLeftTab === 'studioPulse' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>

              {openLeftTab === 'studioPulse' && (
                <div className="hr-pulse-metrics-row">
                  <div className="hr-pulse-stat">
                    <SprintTrophyVector size={26} />
                    <div>
                      <div className="hr-pulse-stat-val">{activeEmployees.length}</div>
                      <div className="hr-pulse-stat-label">Active Crew</div>
                    </div>
                  </div>
                  <div className="hr-pulse-stat">
                    <PulseThumbsVector size={26} />
                    <div>
                      <div className="hr-pulse-stat-val">{hrData.attendance.length}</div>
                      <div className="hr-pulse-stat-label">Logs Synced</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CENTER COLUMN: MINIMAL HRONE FEED WITH VECTOR ILLUSTRATIONS FROM /media/vectorImages/ */}
        <div className="hr-independent-col">
          <div className="hr-col-heading-row" style={{ position: 'relative' }}>
            <h2 className="hr-col-title">Feed</h2>

            <div ref={feedFilterPopoverRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="adm-drawer-close"
                style={{ width: '30px', height: '30px', border: 'none', background: 'transparent' }}
                title="Filter feed"
                onClick={() => setShowFeedFilterMenu((v) => !v)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <line x1="6" y1="12" x2="18" y2="12"></line>
                  <line x1="10" y1="18" x2="14" y2="18"></line>
                </svg>
              </button>

              {showFeedFilterMenu && (
                <div className="hr-menu-popover">
                  {(
                    [
                      ['all', 'All Posts'],
                      ['featured', 'Featured'],
                      ['kudos', 'Recognition'],
                      ['announcement', 'Updates'],
                    ] as const
                  ).map(([fk, label]) => (
                    <button
                      key={fk}
                      type="button"
                      className="hr-menu-item"
                      onClick={() => {
                        setFeedFilter(fk);
                        setShowFeedFilterMenu(false);
                      }}
                    >
                      <span>{label}</span>
                      {feedFilter === fk && <span style={{ color: '#ff5121', fontWeight: 700 }}>Active</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="hr-col-stack">
            {/* Inline Feed / Badge Composer */}
            {composerOpen && (
              <div className="hr-post-card" style={{ borderColor: 'rgba(255, 81, 33, 0.35)' }}>
                <form onSubmit={handlePublishPost} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--adm-text)' }}>
                      {postType === 'kudos' ? 'Give Recognition Badge' : 'New Studio Post'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer', fontSize: '14px' }}
                    >
                      ✕
                    </button>
                  </div>

                  {postType === 'kudos' && (
                    <div>
                      <label className="adm-form-label" style={{ marginBottom: '4px' }}>Recognize / Endorse Crew Member</label>
                      <select
                        className="adm-select"
                        value={kudosTarget}
                        onChange={(e) => setKudosTarget(e.target.value)}
                      >
                        {hrData.employees.map((emp) => (
                          <option key={emp.id} value={emp.fullName}>
                            To: {emp.fullName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Recognition Badges Vector Gallery (/public/media/vectorImages/badges + Admin Uploaded) */}
                  <div style={{ borderTop: '1px solid var(--adm-border)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--adm-text-secondary)' }}>
                        Select Badge Artwork ({badgesList.length} available)
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          className="hr-link-action"
                          onClick={() => setShowBadgeManager((v) => !v)}
                        >
                          {showBadgeManager ? 'Hide Badge Upload' : '+ Upload Badge'}
                        </button>
                      )}
                    </div>

                    <div className="hr-feed-picker-grid">
                      <button
                        type="button"
                        className={`hr-feed-picker-thumb ${selectedBadgeUrl === '' ? 'selected active' : ''}`}
                        onClick={() => setSelectedBadgeUrl('')}
                        style={{ position: 'relative' }}
                      >
                        {selectedBadgeUrl === '' && (
                          <span
                            style={{
                              position: 'absolute',
                              top: '4px',
                              left: '4px',
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              background: '#ff5121',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            ✓
                          </span>
                        )}
                        <div style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--adm-text-muted)' }}>
                          No Badge
                        </div>
                        <div style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--adm-text)', padding: '4px 6px', textAlign: 'center' }}>
                          {postType === 'kudos' ? 'Text Only' : 'Update Only'}
                        </div>
                      </button>

                      {badgesList.map((bdg) => {
                        const isSelected = selectedBadgeUrl === bdg.url;
                        return (
                          <div
                            key={bdg.id}
                            className={`hr-feed-picker-thumb ${isSelected ? 'selected active' : ''}`}
                            style={{ position: 'relative' }}
                            onClick={() => {
                              setSelectedBadgeUrl(bdg.url);
                              setKudosBadge(bdg.title);
                            }}
                          >
                            {isSelected && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: '4px',
                                  left: '4px',
                                  width: '16px',
                                  height: '16px',
                                  borderRadius: '50%',
                                  background: '#ff5121',
                                  color: '#ffffff',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  zIndex: 2,
                                }}
                              >
                                ✓
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBadgeUrl(bdg.url);
                                setKudosBadge(bdg.title);
                              }}
                              style={{ width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'center' }}
                            >
                              <div style={{ background: '#ffffff', borderRadius: '6px', padding: '4px' }}>
                                <img
                                  src={getAssetDisplayUrl(bdg.url)}
                                  alt={bdg.title}
                                  style={{ width: '100%', height: '48px', objectFit: 'contain', display: 'block' }}
                                />
                              </div>
                              <div style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--adm-text)', padding: '4px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {bdg.title}
                              </div>
                            </button>
                            {isAdmin && !bdg.isDefault && bdg.url !== '/media/vectorImages/badges/CraftExcellence.png' && (
                              <button
                                type="button"
                                title="Remove custom badge"
                                onClick={async (ev) => {
                                  ev.stopPropagation();
                                  await hrApi.deleteBadge(bdg.id);
                                  if (selectedBadgeUrl === bdg.url) {
                                    setSelectedBadgeUrl('');
                                  }
                                  await onRefreshHr();
                                  showToast('Removed custom badge');
                                }}
                                style={{
                                  position: 'absolute',
                                  top: '3px',
                                  right: '3px',
                                  width: '18px',
                                  height: '18px',
                                  borderRadius: '50%',
                                  border: 'none',
                                  background: 'rgba(15,23,42,0.72)',
                                  color: '#ffffff',
                                  fontSize: '10px',
                                  cursor: 'pointer',
                                  lineHeight: 1,
                                  zIndex: 3,
                                }}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {isAdmin && showBadgeManager && (
                      <div style={{ background: 'var(--adm-surface-light)', padding: '10px', borderRadius: '8px', border: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--adm-text)' }}>
                          Admin: Upload New Badge Artwork for Members
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <input
                            className="adm-input"
                            style={{ padding: '6px 9px', fontSize: '12px', flex: 1, minWidth: '150px' }}
                            placeholder="Badge Name (e.g. On-Set Hero)"
                            value={newBadgeTitle}
                            onChange={(e) => setNewBadgeTitle(e.target.value)}
                          />
                          <label className="adm-btn adm-btn-secondary" style={{ padding: '6px 12px', fontSize: '11.5px', cursor: 'pointer' }}>
                            <span>{uploadingBadge ? 'Uploading...' : 'Upload Badge Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              disabled={uploadingBadge}
                              onChange={handleUploadBadgeFile}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  <input
                    className="adm-input"
                    placeholder={postType === 'kudos' ? 'Headline...' : 'Post title...'}
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    required
                  />
                  <textarea
                    rows={2}
                    className="adm-textarea"
                    placeholder="Share a quick message with the studio team..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    required
                  />

                  {/* Selectable Feed Illustration Gallery (WebsiteDesign, WebsiteDesign2, + Admin Additions) */}
                  <div style={{ borderTop: '1px solid var(--adm-border)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--adm-text-secondary)' }}>
                        Select Feed Visual (from Studio Gallery)
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--adm-text-secondary)', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={postFeatured}
                            onChange={(e) => setPostFeatured(e.target.checked)}
                          />
                          <span>Mark Featured</span>
                        </label>
                        {isAdmin && (
                          <button
                            type="button"
                            className="hr-link-action"
                            onClick={() => setShowImageManager((v) => !v)}
                          >
                            {showImageManager ? 'Hide Gallery Editor' : '+ Add Feed Image'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="hr-feed-picker-grid">
                      <button
                        type="button"
                        className={`hr-feed-picker-thumb ${selectedFeedImage === '' ? 'selected active' : ''}`}
                        onClick={() => setSelectedFeedImage('')}
                      >
                        <div style={{ height: '54px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--adm-text-muted)' }}>
                          Text Only
                        </div>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--adm-text)', padding: '4px 6px', textAlign: 'center' }}>
                          None
                        </div>
                      </button>

                      {feedImages.map((img) => {
                        const isSelected = selectedFeedImage === img.url;
                        const isBuiltinDefault =
                          img.isDefault ||
                          img.url === '/media/vectorImages/WebsiteDesign.png' ||
                          img.url === '/media/vectorImages/WebsiteDesign2.png';
                        return (
                          <div
                            key={img.id}
                            className={`hr-feed-picker-thumb ${isSelected ? 'selected active' : ''}`}
                            style={{ position: 'relative' }}
                            onClick={() => setSelectedFeedImage(img.url)}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFeedImage(img.url);
                              }}
                              style={{ width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'center' }}
                            >
                              <div style={{ background: '#ffffff', borderRadius: '6px', padding: '4px' }}>
                                <img
                                  src={getAssetDisplayUrl(img.url)}
                                  alt={img.title}
                                  style={{ width: '100%', height: '50px', objectFit: 'contain', display: 'block' }}
                                />
                              </div>
                              <div style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--adm-text)', padding: '4px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {img.title}
                              </div>
                            </button>
                            {isAdmin && !isBuiltinDefault && (
                              <button
                                type="button"
                                title="Remove custom image"
                                onClick={async (ev) => {
                                  ev.stopPropagation();
                                  await hrApi.deleteFeedImage(img.id);
                                  if (selectedFeedImage === img.url) setSelectedFeedImage('');
                                  await onRefreshHr();
                                  showToast('Removed feed image');
                                }}
                                style={{
                                  position: 'absolute',
                                  top: '3px',
                                  right: '3px',
                                  width: '18px',
                                  height: '18px',
                                  borderRadius: '50%',
                                  border: 'none',
                                  background: 'rgba(15,23,42,0.72)',
                                  color: '#ffffff',
                                  fontSize: '10px',
                                  cursor: 'pointer',
                                  lineHeight: 1,
                                }}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {isAdmin && showImageManager && (
                      <div style={{ background: 'var(--adm-surface-light)', padding: '10px', borderRadius: '8px', border: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--adm-text)' }}>
                          Admin: Add Vector / Feed Artwork for Members
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr auto', gap: '6px' }}>
                          <input
                            className="adm-input"
                            style={{ padding: '6px 9px', fontSize: '12px' }}
                            placeholder="Label (e.g. Shoot Plan)"
                            value={newImgTitle}
                            onChange={(e) => setNewImgTitle(e.target.value)}
                          />
                          <input
                            className="adm-input"
                            style={{ padding: '6px 9px', fontSize: '12px' }}
                            placeholder="/media/vectorImages/... or URL"
                            value={newImgUrl}
                            onChange={(e) => setNewImgUrl(e.target.value)}
                          />
                          <button type="button" className="adm-btn adm-btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={handleAddGalleryUrl}>
                            Add URL
                          </button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <label className="adm-btn adm-btn-secondary" style={{ padding: '5px 10px', fontSize: '11.5px', cursor: 'pointer' }}>
                            <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              disabled={uploadingImage}
                              onChange={handleUploadGalleryFile}
                            />
                          </label>
                          <span style={{ fontSize: '11px', color: 'var(--adm-text-muted)' }}>
                            Added visuals immediately appear in every member&apos;s Feed composer.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setComposerOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="adm-btn adm-btn-primary" disabled={isPosting}>
                      {isPosting ? 'Posting...' : 'Publish'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Featured Illustrated Feed Card (Matches HROne Reference Center Card) */}
            {(feedFilter === 'all' || feedFilter === 'featured') && (
              <div className="hr-post-card">
                <div className="hr-post-header">
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                    <div
                      className="hr-avatar-circle"
                      style={{
                        width: '40px',
                        height: '40px',
                        background: heroAuthor.avatarColor || '#7c3aed',
                        fontSize: '13.5px',
                      }}
                    >
                      {heroAuthor.fullName.split(' ').map((p) => p[0]).join('').slice(0, 2)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--adm-text)', lineHeight: 1.25 }}>
                        {heroAuthor.fullName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', lineHeight: 1.3 }}>
                        {heroAuthor.designation} &bull; {heroAuthor.department}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', marginTop: '1px' }}>
                        2d ago
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
                    <button
                      type="button"
                      className={`hr-outline-coral-btn ${featuredAcknowledged ? 'active' : ''}`}
                      onClick={() => {
                        setFeaturedAcknowledged((v) => !v);
                        showToast('Studio culture brief saved');
                      }}
                    >
                      {featuredAcknowledged ? 'Saved' : 'Download'}
                    </button>
                    <span className="hr-featured-pill">Featured</span>
                    <div ref={postMenuPopoverRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                      <button
                        type="button"
                        style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer', padding: '4px' }}
                        aria-label="Post options"
                        onClick={() => setOpenPostMenuId(openPostMenuId === 'featured' ? null : 'featured')}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="5" r="1.8" />
                          <circle cx="12" cy="12" r="1.8" />
                          <circle cx="12" cy="19" r="1.8" />
                        </svg>
                      </button>

                      {openPostMenuId === 'featured' && (
                        <div className="hr-menu-popover">
                          <button
                            type="button"
                            className="hr-menu-item"
                            onClick={() => {
                              setOpenPostMenuId(null);
                              showToast('Link copied');
                            }}
                          >
                            Copy link
                          </button>
                          <button
                            type="button"
                            className="hr-menu-item"
                            onClick={() => {
                              setOpenPostMenuId(null);
                              onNavigateTab('workforce');
                            }}
                          >
                            View team directory
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Minimal 2-Line Editorial Copy with See more */}
                <div style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--adm-text-secondary)' }}>
                  Everyone faces creative blocks — what if we turn every production call into focused momentum and collaborative craft?
                  {featuredExpanded && (
                    <span> Together on set and in post, clarity and calm execution make every frame count.</span>
                  )}
                  <div style={{ textAlign: 'right', marginTop: '2px' }}>
                    <button
                      type="button"
                      className="hr-link-action"
                      onClick={() => setFeaturedExpanded((v) => !v)}
                    >
                      {featuredExpanded ? 'Show less' : '...See more'}
                    </button>
                  </div>
                </div>

                {/* Vector Scene Banner from /public/media/vectorImages/ */}
                <div className="hr-quote-banner-card">
                  <div className="hr-feed-image-showcase" style={{ maxWidth: '300px', margin: '0 auto' }}>
                    <img
                      src={getAssetDisplayUrl(activeFeaturedArtwork)}
                      alt="Featured Studio Visual"
                      style={{ width: '100%', maxHeight: '190px', objectFit: 'contain', display: 'block', background: 'transparent' }}
                    />
                  </div>
                  <div style={{ textAlign: 'center', padding: '4px 8px' }}>
                    <p
                      style={{
                        margin: '0 0 6px',
                        fontSize: '13px',
                        lineHeight: 1.55,
                        color: 'var(--adm-text)',
                        fontWeight: 500,
                      }}
                    >
                      &ldquo;Great production happens when craft, trust, and people move in the same frame.&rdquo;
                    </p>
                    <span style={{ fontSize: '12px', color: 'var(--adm-text-muted)', fontWeight: 500 }}>
                      - CineCraft Studio Ethos
                    </span>
                  </div>
                </div>

                {/* Engagement Count */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill={likedPosts['featured'] ? '#ef4444' : 'none'}
                    stroke={likedPosts['featured'] ? '#ef4444' : 'currentColor'}
                    strokeWidth="2"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                  <span style={{ color: likedPosts['featured'] ? '#ef4444' : undefined, fontWeight: likedPosts['featured'] ? 600 : undefined }}>
                    {Math.max(0, (featuredPostRecord?.likes ?? 90) + (likeDeltas['featured'] || 0))} &bull; {getMergedComments('featured', featuredPostRecord?.comments).length} comments
                  </span>
                </div>

                {/* Tinted Like / Comment Bar */}
                <div className="hr-cheer-strip">
                  <div className="hr-like-btn-wrap">
                    {renderHeartBurst('featured')}
                    <button
                      type="button"
                      className={`hr-cheer-btn ${likedPosts['featured'] ? 'is-liked' : ''} ${cheeredPostId === 'featured' ? 'popped' : ''}`}
                      onClick={() => togglePostLike('featured', true)}
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill={likedPosts['featured'] ? '#ef4444' : 'none'}
                        stroke={likedPosts['featured'] ? '#ef4444' : 'currentColor'}
                        strokeWidth="1.9"
                      >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                      </svg>
                      <span>{likedPosts['featured'] ? 'Liked' : 'Like'}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className="hr-cheer-btn"
                    style={{ color: 'var(--adm-text-secondary)' }}
                    onClick={() => setFeaturedCommentsOpen((v) => !v)}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                    <span>Comment</span>
                  </button>
                </div>

                {featuredCommentsOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px' }}>
                    {getMergedComments('featured', featuredPostRecord?.comments).map((c, ci) => (
                      <div key={ci} style={{ fontSize: '12px', padding: '6px 10px', borderRadius: '6px', background: 'var(--adm-surface-light)', color: 'var(--adm-text-secondary)' }}>
                        <strong style={{ color: 'var(--adm-text)' }}>{c.author}:</strong> {c.text}
                      </div>
                    ))}
                    <form onSubmit={(e) => handleAddComment('featured', e)} style={{ display: 'flex', gap: '8px' }}>
                      <input
                        className="adm-input"
                        style={{ padding: '6px 10px', fontSize: '12px' }}
                        placeholder="Add a comment..."
                        value={commentInputs['featured'] || ''}
                        onChange={(e) => setCommentInputs((prev) => ({ ...prev, featured: e.target.value }))}
                      />
                      <button type="submit" className="adm-btn adm-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Announcements & Kudos Feed Cards */}
            {visibleFeed.length === 0 ? (
              <div className="hr-post-card">
                <EmptyResultState
                  compact
                  title="No posts found"
                  subtitle="Nothing matches your selected feed filter yet."
                />
              </div>
            ) : (
              visibleFeed.map((post, idx) => {
                const targetEmp = hrData.employees.find(
                  (e) => e.fullName.toLowerCase() === (post.targetEmployeeName || '').toLowerCase()
                );
                const authorEmp = hrData.employees.find(
                  (e) =>
                    (post.authorEmail && e.email.toLowerCase() === post.authorEmail.toLowerCase()) ||
                    e.fullName.toLowerCase() === (post.authorName || '').toLowerCase()
                );
                const displayPerson = post.targetEmployeeName || post.authorName;
                const displayAvatar =
                  post.type === 'kudos'
                    ? targetEmp?.avatarUrl || ''
                    : post.authorAvatar || authorEmp?.avatarUrl || (post.authorEmail === currentUser.email ? currentUser.avatar : '') || '';
                const senderAvatar =
                  post.authorAvatar || authorEmp?.avatarUrl || (post.authorEmail === currentUser.email ? currentUser.avatar : '') || '';
                const postBadgeImg =
                  post.badgeImageUrl || (post.type === 'kudos' ? badgesList[0]?.url || '/media/vectorImages/badges/CraftExcellence.png' : '');
                const initials = displayPerson
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const localComments = getMergedComments(post.id, post.comments);

                return (
                  <div key={post.id} className="hr-post-card">
                    <div className="hr-post-header">
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                        <div
                          className="hr-avatar-circle"
                          style={{
                            width: '40px',
                            height: '40px',
                            background: targetEmp?.avatarColor || AVATAR_BG_CYCLE[idx % AVATAR_BG_CYCLE.length],
                            fontSize: '13.5px',
                            overflow: 'hidden',
                          }}
                        >
                          {displayAvatar ? (
                            <img src={getAssetDisplayUrl(displayAvatar)} alt={displayPerson} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            initials
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--adm-text)' }}>
                            {displayPerson}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                            {targetEmp?.designation || post.authorRole}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', marginTop: '1px' }}>
                            {post.createdAt
                              ? new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                              : post.pinned
                              ? 'Pinned Update'
                              : `${idx + 3}d ago`}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {post.featured && <span className="hr-featured-pill">Featured</span>}
                        {postBadgeImg && (
                          <div
                            title={post.badge || 'Recognition Badge'}
                            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
                          >
                            <img
                              src={getAssetDisplayUrl(postBadgeImg)}
                              alt={post.badge || 'Badge'}
                              style={{ width: '48px', height: '48px', objectFit: 'contain', display: 'block' }}
                            />
                            {post.badge && (
                              <span style={{ fontSize: '9.5px', fontWeight: 600, color: 'var(--adm-text-muted)' }}>
                                {post.badge}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--adm-text-secondary)' }}>
                      {post.content}
                    </div>

                    {post.imageUrl && (
                      <div className="hr-feed-image-showcase">
                        <img
                          src={getAssetDisplayUrl(post.imageUrl)}
                          alt={post.title || 'Featured Feed Visual'}
                          style={{ width: '100%', maxHeight: '230px', objectFit: 'contain', display: 'block', padding: '10px' }}
                        />
                      </div>
                    )}

                  {post.type === 'poll' && post.pollOptions?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(() => {
                        const totalVotes = post.pollOptions.reduce((acc, o) => acc + o.votes, 0) || 1;
                        return post.pollOptions.map((opt) => {
                          const pct = Math.round((opt.votes / totalVotes) * 100);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={async () => {
                                await hrApi.interactAnnouncement(post.id, 'vote', opt.id);
                                await onRefreshHr();
                                showToast('Vote recorded');
                              }}
                              style={{
                                position: 'relative',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                border: '1px solid var(--adm-border)',
                                background: 'var(--adm-surface-light)',
                                textAlign: 'left',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '12.5px',
                                color: 'var(--adm-text)',
                              }}
                            >
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  width: `${pct}%`,
                                  background: 'rgba(255, 81, 33, 0.14)',
                                  pointerEvents: 'none',
                                }}
                              />
                              <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                              <span style={{ position: 'relative', zIndex: 1, fontWeight: 600, color: '#ff5121' }}>{pct}%</span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  )}

                  {post.type === 'kudos' && (
                    <div className="hr-received-from">
                      <div
                        className="hr-avatar-circle"
                        style={{ width: '24px', height: '24px', background: '#055dff', fontSize: '10px', overflow: 'hidden' }}
                      >
                        {senderAvatar ? (
                          <img src={getAssetDisplayUrl(senderAvatar)} alt={post.authorName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          post.authorName.split(' ').map((x) => x[0]).join('').slice(0, 2)
                        )}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--adm-text-muted)' }}>
                        From <strong style={{ color: 'var(--adm-text)', fontWeight: 600 }}>{post.authorName}</strong>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill={likedPosts[post.id] ? '#ef4444' : 'none'}
                      stroke={likedPosts[post.id] ? '#ef4444' : 'currentColor'}
                      strokeWidth="2"
                    >
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span style={{ color: likedPosts[post.id] ? '#ef4444' : undefined, fontWeight: likedPosts[post.id] ? 600 : undefined }}>
                      {Math.max(0, post.likes + (likeDeltas[post.id] || 0))} &bull; {localComments.length} comments
                    </span>
                  </div>

                  <div className="hr-cheer-strip">
                    <div className="hr-like-btn-wrap">
                      {renderHeartBurst(post.id)}
                      <button
                        type="button"
                        className={`hr-cheer-btn ${likedPosts[post.id] ? 'is-liked' : ''} ${cheeredPostId === post.id ? 'popped' : ''}`}
                        onClick={() => togglePostLike(post.id, true)}
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill={likedPosts[post.id] ? '#ef4444' : 'none'}
                          stroke={likedPosts[post.id] ? '#ef4444' : 'currentColor'}
                          strokeWidth="1.9"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        <span>{likedPosts[post.id] ? 'Liked' : 'Like'}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      className="hr-cheer-btn"
                      style={{ color: 'var(--adm-text-secondary)' }}
                      onClick={() => setOpenCommentsPostId(openCommentsPostId === post.id ? null : post.id)}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                      </svg>
                      <span>Comment</span>
                    </button>
                  </div>

                  {openCommentsPostId === post.id && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px' }}>
                      {localComments.map((c, ci) => (
                        <div key={ci} style={{ fontSize: '12px', padding: '6px 10px', borderRadius: '6px', background: 'var(--adm-surface-light)', color: 'var(--adm-text-secondary)' }}>
                          <strong style={{ color: 'var(--adm-text)' }}>{c.author}:</strong> {c.text}
                        </div>
                      ))}
                      <form onSubmit={(e) => handleAddComment(post.id, e)} style={{ display: 'flex', gap: '8px' }}>
                        <input
                          className="adm-input"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          placeholder="Add a comment..."
                          value={commentInputs[post.id] || ''}
                          onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        />
                        <button type="submit" className="adm-btn adm-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                          Send
                        </button>
                      </form>
                    </div>
                  )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CREAM BIRTHDAY BANNER + INBOX + CALENDAR + LEAVE BALANCE */}
        <div className="hr-col-stack hr-independent-col">
          {/* Warm Cream Vector Birthday Highlight Card */}
          {widgets.birthdayCard && showBirthdayAlert && (
            <div className="hr-birthday-alert-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <GiftBoxVector size={38} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--adm-text)', lineHeight: 1.25 }}>
                    Happy Birthday !
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)', marginTop: '2px' }}>
                    {activeEmployees.length} crew wishes today
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--adm-text-subtle)', marginTop: '2px' }}>
                    Today
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss alert"
                onClick={() => setShowBirthdayAlert(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--adm-text-muted)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  padding: '2px',
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Compact Inbox Card when pending approvals exist or Inbox widget enabled */}
          {widgets.inbox && (totalInboxPending > 0 || !showBirthdayAlert) && (
            <div className="hr-card">
              <div
                style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', cursor: 'pointer' }}
                onClick={() => setInboxExpanded((v) => !v)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <InboxTrayVector size={36} />
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--adm-text)', lineHeight: 1.1 }}>
                      {totalInboxPending} Pending
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--adm-text-muted)' }}>
                      Approvals waiting review
                    </div>
                  </div>
                </div>
                <span className="hr-link-action">
                  {inboxExpanded ? 'Hide' : 'Review'}
                </span>
              </div>

              {inboxExpanded && (
                <div style={{ padding: '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--adm-border)' }}>
                  {totalInboxPending === 0 && (
                    <EmptyResultState compact title="All caught up" subtitle="No pending items." />
                  )}

                  {isAdmin && pendingPortalReqs.map((req) => (
                    <div key={req.id} className="hr-inbox-row" style={{ padding: '8px 10px', flexDirection: 'column', alignItems: 'stretch', gap: '6px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong style={{ fontWeight: 600 }}>{req.name || req.email}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>Portal Access Request</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button className="adm-btn-approve" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => onApprovePortalAccess(req.id || req.email, 'member')}>
                          Member
                        </button>
                        <button className="adm-btn adm-btn-primary" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => onApprovePortalAccess(req.id || req.email, 'admin')}>
                          Admin
                        </button>
                        <button className="adm-btn-reject" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => onRejectPortalAccess(req.id || req.email)}>
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingLeaves.map((lv) => (
                    <div key={lv.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong style={{ fontWeight: 600 }}>{lv.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          {lv.days}d {lv.leaveType}
                        </div>
                      </div>
                      {isAdmin ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="adm-btn-approve"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideLeave(lv.id, 'Approved', 'Approved via Home');
                              await onRefreshHr();
                              showToast(`Approved leave`);
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="adm-btn-reject"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideLeave(lv.id, 'Rejected', 'Declined');
                              await onRefreshHr();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="hr-kpi-pill amber">Pending HR</span>
                      )}
                    </div>
                  ))}

                  {pendingRegs.map((att) => (
                    <div key={att.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong style={{ fontWeight: 600 }}>{att.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          Attendance ({att.date})
                        </div>
                      </div>
                      {isAdmin ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="adm-btn-approve"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideRegularization(att.id, 'Approved');
                              await onRefreshHr();
                              showToast('Regularized attendance');
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="adm-btn-reject"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideRegularization(att.id, 'Rejected');
                              await onRefreshHr();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="hr-kpi-pill amber">Pending HR</span>
                      )}
                    </div>
                  ))}

                  {pendingExpenses.map((exp) => (
                    <div key={exp.id} className="hr-inbox-row" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px' }}>
                        <strong style={{ fontWeight: 600 }}>{exp.employeeName}</strong>
                        <div style={{ color: 'var(--adm-text-muted)', fontSize: '11px' }}>
                          Claim ₹{Math.round(exp.amount).toLocaleString('en-IN')}
                        </div>
                      </div>
                      {isAdmin ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="adm-btn-approve"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideExpense(exp.id, 'Approved', 'Approved via Inbox');
                              await onRefreshHr();
                              showToast('Claim approved');
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="adm-btn-reject"
                            style={{ padding: '4px 9px', fontSize: '11px' }}
                            onClick={async () => {
                              await hrApi.decideExpense(exp.id, 'Rejected', 'Declined');
                              await onRefreshHr();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="hr-kpi-pill amber">Pending HR</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Calendar Widget */}
          {widgets.calendar && (
            <div>
              <div className="hr-col-heading-row" style={{ marginBottom: '8px' }}>
                <h2 className="hr-col-title">Calendar</h2>
                <button type="button" className="hr-link-action" onClick={() => onNavigateTab('attendance')}>
                  Go to Calendar
                </button>
              </div>

              <div className="hr-card" style={{ padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer', fontSize: '14px', padding: '4px 8px' }}
                    onClick={() => setCalCursor(new Date(year, month - 1, 1))}
                  >
                    &lt;
                  </button>
                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--adm-text)' }}>
                    {calCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer', fontSize: '14px', padding: '4px 8px' }}
                    onClick={() => setCalCursor(new Date(year, month + 1, 1))}
                  >
                    &gt;
                  </button>
                </div>

                <div className="hr-cal-grid">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, di) => (
                    <div key={di} className="hr-cal-dayname">
                      {d}
                    </div>
                  ))}
                  {calendarCells.map((cell, idx) => (
                    <div key={idx} className={`hr-cal-cell ${cell.muted ? 'muted' : cell.tone}`}>
                      {cell.day}
                    </div>
                  ))}
                </div>

                <div className="hr-cal-legend">
                  <span>
                    <i style={{ background: '#ff5121' }} /> Today
                  </span>
                  <span>
                    <i style={{ background: '#e11d48' }} /> Absent
                  </span>
                  <span>
                    <i style={{ background: '#f59e0b' }} /> Leave
                  </span>
                  <span>
                    <i style={{ background: '#055dff' }} /> Present
                  </span>
                  <span>
                    <i style={{ background: '#7c3aed' }} /> Holiday
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Leave Balance Card */}
          {widgets.leaveBalance && (
            <div>
              <div className="hr-col-heading-row" style={{ marginBottom: '8px' }}>
                <h2 className="hr-col-title">Leave Balance</h2>
                <button type="button" className="hr-link-action" onClick={() => onNavigateTab('leaves')}>
                  See all
                </button>
              </div>

              <div className="hr-card">
                <div className="hr-balance-grid">
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.earned}</div>
                    <div className="hr-balance-label">Earned</div>
                  </div>
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.casual}</div>
                    <div className="hr-balance-label">Casual</div>
                  </div>
                  <div className="hr-balance-cell">
                    <div className="hr-balance-num">{leaveBal.sick}</div>
                    <div className="hr-balance-label">Sick / Comp</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
