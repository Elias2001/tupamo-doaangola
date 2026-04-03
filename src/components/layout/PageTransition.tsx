import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

interface PageTransitionProps {
  children: React.ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation();
  const [displayChildren, setDisplayChildren] = useState(children);
  const [isAnimating, setIsAnimating] = useState(false);
  const prevLocationRef = useRef(location.pathname);

  useEffect(() => {
    // Only animate if location actually changed
    if (prevLocationRef.current !== location.pathname) {
      setIsAnimating(true);
      
      // Short delay for exit animation
      const timeout = setTimeout(() => {
        setDisplayChildren(children);
        setIsAnimating(false);
        prevLocationRef.current = location.pathname;
      }, 150);

      return () => clearTimeout(timeout);
    } else {
      setDisplayChildren(children);
    }
  }, [location.pathname, children]);

  return (
    <div
      className={cn(
        "w-full transition-all duration-300 ease-out",
        isAnimating ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0 animate-fade-in"
      )}
    >
      {displayChildren}
    </div>
  );
}