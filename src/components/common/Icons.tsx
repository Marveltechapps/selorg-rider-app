import React from 'react';
import Svg, {Circle, Path, Rect, Polyline, Line} from 'react-native-svg';
import {colors} from '../../theme';

interface IconProps {
  size?: number;
  color?: string;
}

/* ---- bottom tab icons (verbatim paths from the HTML) ---- */

export const HomeIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 11 12 4l8 7"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M6 10v9h12v-9"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BoxIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 8 12 4l9 4-9 4-9-4Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M3 8v8l9 4 9-4V8"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Svg>
);

export const BarChartIcon = ({
  size = 22,
  color = colors.textFaint,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 19V10M12 19V5M19 19v-6"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
  </Svg>
);

export const ClockIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={8} stroke={color} strokeWidth={1.8} />
    <Path
      d="M12 7.5V12l3 2"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

export const UserIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={8} r={3.4} stroke={color} strokeWidth={1.8} />
    <Path
      d="M5.5 19a6.5 6.5 0 0 1 13 0"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

/* ---- misc ---- */

export const CheckIcon = ({
  size = 14,
  color = colors.white,
  strokeWidth = 2.2,
}: IconProps & {strokeWidth?: number}) => (
  <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
    <Path
      d="M3 7.5 6 10.5 11 4"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BigCheckIcon = ({size = 52, color = colors.white}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 52 52" fill="none">
    <Path
      d="M14 27 22 35 38 17"
      stroke={color}
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CrossIcon = ({size = 34, color = colors.danger}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 34 34" fill="none">
    <Path
      d="M11 11 23 23M23 11 11 23"
      stroke={color}
      strokeWidth={3.4}
      strokeLinecap="round"
    />
  </Svg>
);

export const ClockMiniIcon = ({
  size = 12,
  color = colors.primary,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
    <Circle cx={6} cy={6} r={5} stroke={color} strokeWidth={1.4} />
    <Path
      d="M6 3.2V6l1.8 1.1"
      stroke={color}
      strokeWidth={1.4}
      strokeLinecap="round"
    />
  </Svg>
);

export const CalendarIcon = ({size = 20, color = colors.slate}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <Rect
      x={3}
      y={4}
      width={14}
      height={13}
      rx={2}
      stroke={color}
      strokeWidth={1.5}
    />
    <Path
      d="M3 8h14M7 2.5v3M13 2.5v3"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  </Svg>
);

export const BoxSmallIcon = ({size = 17, color = colors.info}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <Path
      d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5v-7Z"
      stroke={color}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  </Svg>
);

export const ClockSmallIcon = ({
  size = 17,
  color = colors.purpleIcon,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <Circle cx={10} cy={10} r={7.5} stroke={color} strokeWidth={1.5} />
    <Path
      d="M10 5.5V10l3 1.8"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  </Svg>
);

export const CalendarSmallIcon = ({
  size = 17,
  color = colors.amber,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <Rect
      x={3}
      y={4}
      width={14}
      height={13}
      rx={2}
      stroke={color}
      strokeWidth={1.5}
    />
    <Path
      d="M3 8h14M7 2.5v3M13 2.5v3"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  </Svg>
);

export const SendIcon = ({size = 18, color = colors.white}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12 20 4l-4 16-4-7-8-1Z" fill={color} />
  </Svg>
);

export const PhoneIcon = ({size = 16, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7.2 3.8h2.6l1.2 3.1-1.6 1.1a12.4 12.4 0 0 0 5.6 5.6l1.1-1.6 3.1 1.2v2.6c0 .7-.6 1.4-1.3 1.5-7.2.9-13.3-5.2-12.4-12.4.1-.7.8-1.3 1.7-1.5Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChatIcon = ({size = 16, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7A2.5 2.5 0 0 1 16.5 16H10l-4 3.2V16H7.5A2.5 2.5 0 0 1 5 13.5v-7Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </Svg>
);

/** Logout: door frame with an arrow leaving it. SVG, so it renders on every
 *  Android font (the old "⏻" glyph showed as a blank box). */
export const LogoutIcon = ({size = 18, color = colors.danger}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H9"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
    <Path
      d="M14 8l4 4-4 4M18 12H9"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MotorbikeIcon = ({size = 20, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={5.5} cy={17} r={2.5} stroke={color} strokeWidth={1.7} />
    <Circle cx={18.5} cy={17} r={2.5} stroke={color} strokeWidth={1.7} />
    <Path
      d="M8 17h8M13 17V10l4 2h2M13 10l-2-3H8l-2 3h2"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M13 7h3"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const ScooterIcon = ({size = 20, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={6} cy={17} r={2.5} stroke={color} strokeWidth={1.7} />
    <Circle cx={18} cy={17} r={2.5} stroke={color} strokeWidth={1.7} />
    <Path
      d="M8.5 17h7M14 17V9l3 3h2M14 9h-3L9 13H6.5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 6h3"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const AutoRickshawIcon = ({
  size = 20,
  color = colors.primary,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={7} cy={18} r={2} stroke={color} strokeWidth={1.7} />
    <Circle cx={17} cy={18} r={2} stroke={color} strokeWidth={1.7} />
    <Path
      d="M5 18H3V9l4-3h10l2 3v9h-2"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M9 18h6M7 9h10M7 9V6"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M10 6V4h4v2"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const EvAutoIcon = ({size = 20, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={7} cy={18} r={2} stroke={color} strokeWidth={1.7} />
    <Circle cx={17} cy={18} r={2} stroke={color} strokeWidth={1.7} />
    <Path
      d="M5 18H3V9l4-3h10l2 3v9h-2"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M9 18h6M7 9h10"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
    <Path
      d="M13 6l-2 3h2l-2 3"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BicycleIcon = ({size = 20, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={6} cy={16} r={3.5} stroke={color} strokeWidth={1.7} />
    <Circle cx={18} cy={16} r={3.5} stroke={color} strokeWidth={1.7} />
    <Path
      d="M6 16l4-7h4l4 7"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M10 9h4M12 9V7"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
    <Path
      d="M6 16l6-7"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const BuildingIcon = ({
  size = 20,
  color = colors.primary,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 20V8l9-5 9 5v12H3Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M9 20v-6h6v6"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M9 10h.01M15 10h.01"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

export const DocumentIcon = ({
  size = 20,
  color = colors.primary,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 3h9l4 4v14H6V3Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M14 3v5h5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M9 13h6M9 17h4"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const GraduationIcon = ({
  size = 20,
  color = colors.primary,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4L2 9l10 5 10-5-10-5Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path
      d="M6 11.5v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M20 9v5"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const ChevronRightIcon = ({
  size = 16,
  color = colors.textFaint,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 5l7 7-7 7"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/* ---- shift break controls (Home online/break toggle) ---- */

/** Two filled bars — "pause taking orders". Replaces the old ⏸ text glyph. */
export const PauseIcon = ({size = 14, color = colors.textSecondary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={7} y={5} width={3.6} height={14} rx={1.4} fill={color} />
    <Rect x={13.4} y={5} width={3.6} height={14} rx={1.4} fill={color} />
  </Svg>
);

/** Filled triangle — "resume taking orders". Replaces the old ▶ text glyph. */
export const PlayIcon = ({size = 14, color = colors.textSecondary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10-6.4a1 1 0 0 0 0-1.7l-10-6.4A1 1 0 0 0 8 5.6z"
      fill={color}
    />
  </Svg>
);

export const BackArrowIcon = ({
  size = 22,
  color = colors.textFaint,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 19l-7-7 7-7"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MailIcon = ({size = 18, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3} y={5} width={18} height={14} rx={2} stroke={color} strokeWidth={1.7} />
    <Path
      d="M3 8l9 6 9-6"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const InfoIcon = ({size = 15, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.8} />
    <Path
      d="M12 11v5"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Circle cx={12} cy={7.5} r={0.9} fill={color} />
  </Svg>
);

export const WarningIcon = ({
  size = 15,
  color = colors.danger,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3L2 20h20L12 3Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path
      d="M12 10v5"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Circle cx={12} cy={17.5} r={0.9} fill={color} />
  </Svg>
);

/* ---- KYC / document icons ---- */

export const IdCardIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2} y={5} width={20} height={14} rx={2} stroke={color} strokeWidth={1.7} />
    <Circle cx={8} cy={12} r={2.5} stroke={color} strokeWidth={1.5} />
    <Path d="M13 10h5M13 14h3" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const CreditCardIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2} y={5} width={20} height={14} rx={2} stroke={color} strokeWidth={1.7} />
    <Path d="M2 10h20" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    <Path d="M6 15h4M14 15h2" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const LicenceIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3} y={4} width={18} height={16} rx={2} stroke={color} strokeWidth={1.7} />
    <Path d="M7 8h10M7 12h6M7 16h4" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const CarRegIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 17H3v-5l2-5h14l2 5v5h-2" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={7} cy={17} r={2} stroke={color} strokeWidth={1.5} />
    <Circle cx={17} cy={17} r={2} stroke={color} strokeWidth={1.5} />
    <Path d="M5 12h14" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
  </Svg>
);

export const ShieldDocIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3L4 7v6c0 4.4 3.4 8.5 8 9.5 4.6-1 8-5.1 8-9.5V7l-8-4z" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
    <Path d="M9 12l2 2 4-4" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const UploadCloudIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Polyline points="17 8 12 3 7 8" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Line x1={12} y1={3} x2={12} y2={15} stroke={color} strokeWidth={1.7} strokeLinecap="round" />
  </Svg>
);

export const CheckCircleSolidIcon = ({size = 22, color = '#22c55e'}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={10} fill={color} />
    <Path d="M8 12l3 3 5-5" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const AlertCircleIcon = ({size = 22, color = '#ef4444'}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={10} stroke={color} strokeWidth={1.7} />
    <Path d="M12 8v4M12 16h.01" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
  </Svg>
);

export const CameraIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={12} cy={13} r={4} stroke={color} strokeWidth={1.7} />
  </Svg>
);

/* ---- General UI icons ---- */

export const BellIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const GearIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.7} />
    <Path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const GlobeIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={10} stroke={color} strokeWidth={1.7} />
    <Path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ShieldIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ScrollIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SpeakerIcon = ({size = 22, color = colors.textFaint}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 5L6 9H2v6h4l5 4V5z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const WalletIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M16 3H8L4 7h16l-4-4z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={16} cy={14} r={1.5} fill={color} />
  </Svg>
);

export const MoneyIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2} y={6} width={20} height={12} rx={2} stroke={color} strokeWidth={1.7} />
    <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.5} />
    <Path d="M6 6v12M18 6v12" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
  </Svg>
);

export const HeadphonesIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 18v-6a9 9 0 0118 0v6" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const HourglassIcon = ({size = 22, color = colors.warn}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 2h14M5 22h14M6 2v4l6 6-6 6v4M18 2v4l-6 6 6 6v4" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const MapIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7M9 20l6-3M9 20V7m6 13l4.553 2.276A1 1 0 0021 21.382V10.618a1 1 0 00-.553-.894L15 7m0 13V7M9 7l6-3" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const MapPinIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={12} cy={10} r={3} stroke={color} strokeWidth={1.7} />
  </Svg>
);

export const NoteIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const VanIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1 3h13v13H1zM14 8h4l3 3v5h-7V8z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={5.5} cy={18.5} r={2.5} stroke={color} strokeWidth={1.5} />
    <Circle cx={18.5} cy={18.5} r={2.5} stroke={color} strokeWidth={1.5} />
  </Svg>
);

export const UserCircleIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={10} stroke={color} strokeWidth={1.7} />
    <Circle cx={12} cy={10} r={3} stroke={color} strokeWidth={1.5} />
    <Path d="M6 20c0-3 2.7-5 6-5s6 2 6 5" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

/* ---- Kit item icons ---- */

export const BagIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 6h18" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    <Path d="M16 10a4 4 0 01-8 0" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const TshirtIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.57a1 1 0 001 .85H6v10a1 1 0 001 1h10a1 1 0 001-1V10h2.15a1 1 0 001-.85l.58-3.57a2 2 0 00-1.35-2.12z" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const HelmetIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C7.03 2 3 6.03 3 11v3h18v-3c0-4.97-4.03-9-9-9z" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 14a9 9 0 0018 0" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    <Path d="M2 14h20" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const GiftIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={2} y={8} width={20} height={4} rx={1} stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 8v14M3 12v7a2 2 0 002 2h14a2 2 0 002-2v-7" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M7.5 8C6.12 8 5 6.88 5 5.5 5 4.12 6.12 3 7.5 3c2 0 3.5 2.5 4.5 5-1 2.5-2.5 5-4.5 5C6.12 13 5 11.88 5 10.5M16.5 8c1.38 0 2.5-1.12 2.5-2.5S17.88 3 16.5 3c-2 0-3.5 2.5-4.5 5 1 2.5 2.5 5 4.5 5 1.38 0 2.5-1.12 2.5-2.5" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SmartphoneIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={5} y={2} width={14} height={20} rx={2} stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 18h.01" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const BankIcon = ({size = 22, color = colors.primary}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 10h18M3 10l9-7 9 7M3 10v11h18V10M7 14v4M12 14v4M17 14v4" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
