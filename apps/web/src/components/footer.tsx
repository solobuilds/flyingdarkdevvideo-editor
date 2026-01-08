"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { RiDiscordFill, RiTwitterXLine } from "react-icons/ri";
import { FaGithub } from "react-icons/fa6";
import { Sparkles } from "lucide-react";
import { SOCIAL_LINKS } from "@/constants/site";

export function Footer() {
  return (
    <motion.footer
      className="relative bg-background border-t border-white/10 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.8, duration: 0.8 }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-purple-500/5 via-transparent to-transparent pointer-events-none" />
      <div className="max-w-5xl mx-auto px-8 py-12 relative">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-8">
          <div className="md:col-span-1 max-w-sm">
            <div className="flex justify-start items-center gap-3 mb-4">
              <motion.div
                className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center"
                whileHover={{ scale: 1.1, rotate: 5 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <Sparkles className="w-5 h-5 text-white" />
              </motion.div>
              <span className="font-bold text-lg bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                FlyingDarkDev
              </span>
            </div>
            <p className="text-sm md:text-left text-muted-foreground mb-5">
              Create stunning videos with the most powerful free video editor.
              Beautiful, fast, and works everywhere.
            </p>
            <div className="flex justify-start gap-4">
              <motion.div
                whileHover={{ scale: 1.2, y: -2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Link
                  href={SOCIAL_LINKS.github}
                  className="text-muted-foreground hover:text-purple-500 transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaGithub className="h-5 w-5" />
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.2, y: -2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Link
                  href={SOCIAL_LINKS.twitter}
                  className="text-muted-foreground hover:text-pink-500 transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <RiTwitterXLine className="h-5 w-5" />
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.2, y: -2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Link
                  href={SOCIAL_LINKS.discord}
                  className="text-muted-foreground hover:text-orange-400 transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <RiDiscordFill className="h-5 w-5" />
                </Link>
              </motion.div>
            </div>
          </div>

          <div className="flex gap-12 justify-start items-start py-2">
            <div>
              <h3 className="font-semibold text-foreground mb-4">Resources</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/roadmap"
                    className="text-muted-foreground hover:text-purple-500 transition-colors"
                  >
                    Roadmap
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="text-muted-foreground hover:text-purple-500 transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="text-muted-foreground hover:text-purple-500 transition-colors"
                  >
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <Link
                    href="/why-not-capcut"
                    className="text-muted-foreground hover:text-red-500 transition-colors font-medium"
                  >
                    Fuck Video Editors
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-4">Company</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/contributors"
                    className="text-muted-foreground hover:text-purple-500 transition-colors"
                  >
                    Contributors
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="text-muted-foreground hover:text-purple-500 transition-colors"
                  >
                    About
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>© 2026 FlyingDarkDev. All Rights Reserved</span>
          </div>
          <div className="text-sm text-muted-foreground">
            Made with <span className="text-pink-500">♥</span> by FlyingDarkDev
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
