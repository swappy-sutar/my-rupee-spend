import calendarImg from '../../assets/login-page-images/calendar.png';
import checklistImg from '../../assets/login-page-images/expense-checklist.png';
import goldRupeeImg from '../../assets/login-page-images/gold-Rupee.png';
import moneyBagImg from '../../assets/login-page-images/money-bag.png';
import paymentCardImg from '../../assets/login-page-images/payment-card.png';
import savingsTargetImg from '../../assets/login-page-images/savings-target.png';

const UNIFORM_SIZE_CLASS = 'h-24 w-24 sm:h-32 sm:w-32 lg:h-44 lg:w-44';

const FLOATING_ITEMS = [
  {
    src: goldRupeeImg,
    alt: 'Gold Rupee',
    posClass: 'left-[7%] top-[6%] lg:left-[14%] lg:top-[9%]',
    animClass: 'animate-auth-float-a',
    rot: '-12deg',
    duration: '7.2s',
    delay: '0s',
    enterDelay: '0.05s',
    glow: 'rgba(245, 158, 11, 0.24)',
    opacityClass: 'opacity-70 sm:opacity-85 dark:opacity-75',
  },
  {
    src: paymentCardImg,
    alt: 'Payment Card',
    posClass: 'right-[4%] top-[11%] lg:right-[7%] lg:top-[13%]',
    animClass: 'animate-auth-float-b',
    rot: '12deg',
    duration: '8.4s',
    delay: '-1.8s',
    enterDelay: '0.14s',
    glow: 'rgba(139, 92, 246, 0.28)',
    opacityClass: 'opacity-70 sm:opacity-85 dark:opacity-75',
  },
  {
    src: moneyBagImg,
    alt: 'Money Bag',
    posClass: 'hidden sm:block left-[3%] top-[42%] lg:left-[5%] lg:top-[41%]',
    animClass: 'animate-auth-float-b',
    rot: '8deg',
    duration: '9.1s',
    delay: '-3.2s',
    enterDelay: '0.22s',
    glow: 'rgba(16, 185, 129, 0.22)',
    opacityClass: 'opacity-65 sm:opacity-85 dark:opacity-75',
  },
  {
    src: checklistImg,
    alt: 'Expense Checklist',
    posClass: 'hidden sm:block right-[8%] top-[47%] lg:right-[15%] lg:top-[46%]',
    animClass: 'animate-auth-float-a',
    rot: '-8deg',
    duration: '7.8s',
    delay: '-2.4s',
    enterDelay: '0.28s',
    glow: 'rgba(147, 51, 234, 0.24)',
    opacityClass: 'opacity-65 sm:opacity-85 dark:opacity-75',
  },
  {
    src: calendarImg,
    alt: 'Calendar',
    posClass: 'bottom-[5%] left-[8%] lg:bottom-[8%] lg:left-[14%]',
    animClass: 'animate-auth-float-a',
    rot: '11deg',
    duration: '8.8s',
    delay: '-4.1s',
    enterDelay: '0.18s',
    glow: 'rgba(124, 58, 237, 0.25)',
    opacityClass: 'opacity-70 sm:opacity-85 dark:opacity-75',
  },
  {
    src: savingsTargetImg,
    alt: 'Savings Target',
    posClass: 'bottom-[4%] right-[4%] lg:bottom-[6%] lg:right-[6%]',
    animClass: 'animate-auth-float-b',
    rot: '-11deg',
    duration: '7.6s',
    delay: '-0.9s',
    enterDelay: '0.26s',
    glow: 'rgba(236, 72, 153, 0.22)',
    opacityClass: 'opacity-70 sm:opacity-85 dark:opacity-75',
  },
];

const SPARKLES = [
  { pos: 'left-[18%] top-[22%]', size: 'h-1.5 w-1.5', duration: '4.6s', delay: '0s' },
  { pos: 'left-[28%] top-[74%]', size: 'h-2 w-2', duration: '5.8s', delay: '-1.4s' },
  { pos: 'left-[74%] top-[24%]', size: 'h-2 w-2', duration: '5.2s', delay: '-2.1s' },
  { pos: 'left-[82%] top-[72%]', size: 'h-1.5 w-1.5', duration: '4.9s', delay: '-0.8s' },
  { pos: 'left-[50%] top-[12%]', size: 'h-1.5 w-1.5', duration: '6.2s', delay: '-3.0s' },
  { pos: 'left-[15%] top-[62%]', size: 'h-1 w-1', duration: '4.3s', delay: '-1.9s' },
  { pos: 'left-[86%] top-[38%]', size: 'h-1 w-1', duration: '5.4s', delay: '-2.7s' },
];

export function AuthBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Subtle radial-masked dot grid for depth */}
      <div
        className="absolute inset-0 opacity-35 dark:opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgb(var(--sw-primary-rgb) / 0.28) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 50%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 70% at 50% 50%, #000 35%, transparent 100%)',
        }}
      />

      {/* Drifting cinematic aurora orbs */}
      <div
        className="animate-auth-aurora absolute -left-28 -top-28 h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{
          '--aurora-duration': '18s',
          background:
            'radial-gradient(circle, rgba(124, 58, 237, 0.28), rgba(109, 40, 217, 0.08) 55%, transparent 72%)',
        }}
      />
      <div
        className="animate-auth-aurora absolute -bottom-32 -right-24 h-[30rem] w-[30rem] rounded-full blur-3xl"
        style={{
          '--aurora-duration': '22s',
          '--aurora-delay': '-7s',
          background:
            'radial-gradient(circle, rgba(168, 85, 247, 0.24), rgba(236, 72, 153, 0.08) 55%, transparent 72%)',
        }}
      />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className="animate-auth-aurora h-[34rem] w-[34rem] rounded-full blur-3xl"
          style={{
            '--aurora-duration': '16s',
            '--aurora-delay': '-3s',
            background:
              'radial-gradient(circle, rgba(139, 92, 246, 0.16), rgba(245, 158, 11, 0.05) 50%, transparent 72%)',
          }}
        />
      </div>

      {/* Twinkling ambient dust particles */}
      {SPARKLES.map((sparkle, index) => (
        <span
          key={index}
          className={`animate-auth-sparkle absolute rounded-full bg-violet-400/80 shadow-[0_0_12px_rgba(167,139,250,0.9)] dark:bg-violet-300/80 ${sparkle.pos} ${sparkle.size}`}
          style={{
            '--sparkle-duration': sparkle.duration,
            '--sparkle-delay': sparkle.delay,
          }}
        />
      ))}

      {/* Floating 3D illustrations */}
      {FLOATING_ITEMS.map((item) => (
        <div
          key={item.alt}
          className={`animate-auth-item absolute ${item.posClass}`}
          style={{ '--enter-delay': item.enterDelay }}
        >
          <div
            className={`relative ${item.animClass}`}
            style={{
              '--float-rot': item.rot,
              '--float-duration': item.duration,
              '--float-delay': item.delay,
            }}
          >
            {/* Soft colored backlight behind each illustration */}
            <div
              className="absolute inset-2 -z-10 rounded-full blur-2xl"
              style={{ background: item.glow }}
            />
            <img
              src={item.src}
              alt=""
              loading="lazy"
              className={`${UNIFORM_SIZE_CLASS} rounded-2xl object-contain drop-shadow-[0_18px_28px_rgba(17,12,28,0.28)] ${item.opacityClass}`}
            />
          </div>
        </div>
      ))}

      {/* Subtle cinematic edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 52%, rgb(var(--sw-bg-rgb) / 0.55) 100%)',
        }}
      />
    </div>
  );
}
