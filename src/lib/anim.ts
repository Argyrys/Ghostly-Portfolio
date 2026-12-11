import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function motionOK(): boolean {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function splitChars(text: string): string[] {
  return Array.from(text);
}

export { gsap, ScrollTrigger };
