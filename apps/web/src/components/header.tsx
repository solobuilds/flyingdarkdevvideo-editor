"use client";

import Link from "next/link";
import { Button } from "./ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { HeaderBase } from "./header-base";
import { ThemeToggle } from "./theme-toggle";
import { motion } from "motion/react";

export function Header() {
  const leftContent = (
    <Link href="/" className="flex items-center gap-3 group">
      <motion.div
        className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center"
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        <Sparkles className="w-5 h-5 text-white" />
        <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 blur-md opacity-50 group-hover:opacity-75 transition-opacity" />
      </motion.div>
      <span className="text-xl font-bold hidden md:block bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
        FlyingDarkDev
      </span>
    </Link>
  );

  const rightContent = (
    <nav className="flex items-center gap-2">
      <div className="flex items-center gap-4">
        <Link href="/blog">
          <Button
            variant="text"
            className="text-sm p-0 hover:text-purple-500 transition-colors"
          >
            Blog
          </Button>
        </Link>
        <Link href="/contributors">
          <Button
            variant="text"
            className="text-sm p-0 hover:text-purple-500 transition-colors"
          >
            Contributors
          </Button>
        </Link>
      </div>
      <Link href="/projects">
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            size="sm"
            className="text-sm ml-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 border-0"
          >
            Projects
            <ArrowRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </Link>
      <ThemeToggle className="mr-2" />
    </nav>
  );

  return (
    <div className="sticky top-4 z-50 mx-4 md:mx-0">
      <HeaderBase
        className="bg-background/80 backdrop-blur-xl border border-white/10 rounded-2xl max-w-3xl mx-auto mt-4 pl-4 pr-[11px] shadow-lg"
        leftContent={leftContent}
        rightContent={rightContent}
      />
    </div>
  );
}
