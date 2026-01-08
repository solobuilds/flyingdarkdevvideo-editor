"use client";

import { motion } from "motion/react";
import {
  Video,
  Layers,
  Wand2,
  Download,
  Lock,
  Smartphone,
  Sparkles,
  Clock,
} from "lucide-react";

const features = [
  {
    icon: Video,
    title: "Multi-Track Timeline",
    description:
      "Professional-grade timeline with unlimited video and audio tracks. Drag, drop, and arrange your content with precision.",
    gradient: "from-purple-500 to-indigo-500",
  },
  {
    icon: Layers,
    title: "Layer Effects",
    description:
      "Stack effects, filters, and overlays. Create stunning compositions with our intuitive layering system.",
    gradient: "from-pink-500 to-rose-500",
  },
  {
    icon: Wand2,
    title: "Smart Editing",
    description:
      "AI-powered tools help you cut, trim, and enhance your videos automatically. Save hours of manual work.",
    gradient: "from-orange-500 to-amber-500",
  },
  {
    icon: Download,
    title: "Export Anywhere",
    description:
      "Export in multiple formats optimized for social media, web, or professional use. No watermarks, ever.",
    gradient: "from-green-500 to-emerald-500",
  },
  {
    icon: Lock,
    title: "100% Private",
    description:
      "Your videos never leave your device. All processing happens locally in your browser.",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    icon: Smartphone,
    title: "Works Everywhere",
    description:
      "Edit on any device with a modern browser. Your projects sync seamlessly across platforms.",
    gradient: "from-violet-500 to-purple-500",
  },
  {
    icon: Sparkles,
    title: "Beautiful Transitions",
    description:
      "Choose from dozens of smooth transitions and effects to make your videos stand out.",
    gradient: "from-fuchsia-500 to-pink-500",
  },
  {
    icon: Clock,
    title: "Real-Time Preview",
    description:
      "See your changes instantly with our lightning-fast preview engine. No waiting, just creating.",
    gradient: "from-teal-500 to-green-500",
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 px-4 relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-orange-500/10 border border-purple-500/20 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 text-purple-500" />
            <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
              Powerful Features
            </span>
          </span>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Everything You Need to
            <span className="block bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
              Create Amazing Videos
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Professional video editing tools that are actually easy to use. No
            steep learning curve, just pure creativity.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -8, scale: 1.02 }}
              className="group relative p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-300"
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div
                className={`relative w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 shadow-lg`}
              >
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="relative text-lg font-semibold mb-2">
                {feature.title}
              </h3>
              <p className="relative text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
