"use client";

import { motion } from "motion/react";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Alex Chen",
    role: "Content Creator",
    avatar: "A",
    content:
      "FlyingDarkDev has completely changed how I edit videos. The interface is so intuitive, and the fact that everything runs in my browser is incredible.",
    rating: 5,
  },
  {
    name: "Sarah Miller",
    role: "Social Media Manager",
    avatar: "S",
    content:
      "Finally, a video editor that respects my privacy! I can edit client videos without worrying about data leaving my computer.",
    rating: 5,
  },
  {
    name: "David Park",
    role: "YouTuber",
    avatar: "D",
    content:
      "The multi-track timeline is incredibly smooth. I've tried many online editors, but this one actually feels professional.",
    rating: 5,
  },
  {
    name: "Emma Wilson",
    role: "Freelance Editor",
    avatar: "E",
    content:
      "No watermarks, no subscriptions, no limitations. This is what every video editor should be. Absolutely love it!",
    rating: 5,
  },
  {
    name: "Mike Johnson",
    role: "Marketing Director",
    avatar: "M",
    content:
      "We use FlyingDarkDev for all our marketing videos now. It's fast, reliable, and the export quality is fantastic.",
    rating: 5,
  },
  {
    name: "Lisa Zhang",
    role: "Film Student",
    avatar: "L",
    content:
      "As a student, I couldn't afford expensive editing software. FlyingDarkDev gives me everything I need for free!",
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section className="py-24 px-4 relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-1/2 left-0 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 right-0 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Loved by
            <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
              {" "}
              Creators
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            See what our community has to say about their experience with
            FlyingDarkDev.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="relative p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
            >
              <Quote className="absolute top-4 right-4 w-8 h-8 text-purple-500/20" />
              <div className="flex items-center gap-1 mb-4">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 text-yellow-500 fill-yellow-500"
                  />
                ))}
              </div>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                "{testimonial.content}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center text-white font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
