import { motion } from "framer-motion";
import { navItems } from "../data";

type Props = {
  active: string;
  hidden: boolean;
  onNavigate: (id: string) => void;
};

export default function FloatingNav({ active, hidden, onNavigate }: Props) {
  return (
    <motion.nav
      className="floating-nav"
      aria-label="Primary"
      initial={{ y: -36, opacity: 0 }}
      animate={{ y: hidden ? -52 : 0, opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.7, delay: hidden ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <ol className="floating-nav__list">
        {navItems.map((item) => {
          const isActive = item.id === active;
          return (
            <li key={item.id} className="floating-nav__item" data-active={isActive}>
              {isActive && (
                <motion.span
                  layoutId="nav-indicator"
                  className="floating-nav__indicator"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <button
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ol>
    </motion.nav>
  );
}
