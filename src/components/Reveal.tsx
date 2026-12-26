"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Lets something rise into place the first time it is scrolled to.
export default function Reveal({ className, delay = 0, children }: { className?: string; delay?: number; children: ReactNode }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 70, scale: 0.94 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
    viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.95, delay, ease: [0.22, 1, 0.36, 1] }}>
    {children}
  </motion.div>;
}
