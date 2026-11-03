'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  SiTypescript,
  SiJavascript,
  SiPython,
  SiC,
  SiHtml5,
  SiCss,
  SiTailwindcss,
  SiNodedotjs,
  SiMysql,
  SiSupabase,
  SiShadcnui,
  SiGit,
  SiNextdotjs,
  SiReact,
  SiFramer,
  SiHeroui,
  SiPostgresql,
} from 'react-icons/si'
import { FaGithub } from 'react-icons/fa'
import { featuredProjects } from '@/constants/projects'
import { motion } from 'framer-motion'
import MagneticTechBadge from '@/components/ui/magnetic-tech-badge'

interface AboutProps {
  onClose: () => void
}

export default function About({ onClose }: AboutProps) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="border-primary/10 bg-primary/10 dark:border-primary/10 dark:bg-background/10 w-96 rounded-2xl border shadow-lg backdrop-blur-sm md:w-2xl">
        <div className="scrollbar-hidden relative h-125 overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-foreground text-3xl font-bold">About Me</DialogTitle>
          </DialogHeader>
          <div className="text-muted-foreground/70 mt-4 text-sm">
            <p>
              {' '}
              Hey there! I’m <span className="text-primary font-medium">ŊʂƓ PRIYANSHU</span>, a
              B.Tech CSE student and the CEO of{' '}
              <span className="text-primary font-semibold">Creator's World</span> — a creative space
              for creative people. I enjoy building clean, functional, and beautiful websites, and
              yes, I usually do it with the help of AI. I’m being honest because that’s how I actually work — combining
              logic, creativity, and AI-assisted development to make great things. I work with{' '}
              <span className="text-primary font-semibold">Next.js</span>,{' '}
              <span className="text-primary font-semibold">Tailwind CSS</span>, and{' '}
              <span className="text-primary font-semibold">TypeScript</span>, and I’ve built Discord
              bots, developer tools, and open-source projects. Let’s connect, collaborate, and
              create something meaningful together!{' '}
            </p>
          </div>

          <DialogHeader className="mt-6">
            <DialogTitle className="text-foreground text-3xl font-bold">Skills</DialogTitle>
          </DialogHeader>

          <div className="text-muted-foreground mt-4 space-y-5 text-2xl">
            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                Languages
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {[
                  { name: 'TypeScript', icon: SiTypescript },
                  { name: 'JavaScript', icon: SiJavascript },
                  { name: 'Python', icon: SiPython },
                  { name: 'C', icon: SiC },
                  { name: 'HTML5', icon: SiHtml5 },
                  { name: 'CSS3', icon: SiCss },
                ].map(item => (
                  <MagneticTechBadge key={item.name} name={item.name} icon={item.icon} />
                ))}
              </div>
            </div>

            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                Frontend
              </p>
              <div className="flex justify-center gap-3">
                {[
                  { name: 'React', icon: SiReact },
                  { name: 'Next.js', icon: SiNextdotjs },
                ].map(item => (
                  <MagneticTechBadge key={item.name} name={item.name} icon={item.icon} />
                ))}
              </div>
            </div>

            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                Backend
              </p>
              <div className="flex justify-center gap-3">
                <MagneticTechBadge name="Node.js" icon={SiNodedotjs} />
              </div>
            </div>

            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                UI / Motion
              </p>
              <div className="flex justify-center gap-3">
                {[
                  { name: 'shadcn/ui', icon: SiShadcnui },
                  { name: 'Framer Motion', icon: SiFramer },
                  { name: 'HeroUI', icon: SiHeroui },
                ].map(item => (
                  <MagneticTechBadge key={item.name} name={item.name} icon={item.icon} />
                ))}
              </div>
            </div>

            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                Database
              </p>
              <div className="flex justify-center gap-3">
                {[
                  { name: 'Supabase', icon: SiSupabase },
                  { name: 'MySQL', icon: SiMysql },
                  { name: 'PostgreSQL', icon: SiPostgresql },
                ].map(item => (
                  <MagneticTechBadge key={item.name} name={item.name} icon={item.icon} />
                ))}
              </div>
            </div>

            <div>
              <p className="text-primary mb-2.5 text-center text-xs font-semibold uppercase tracking-wider">
                CI / Integration
              </p>
              <div className="flex justify-center gap-3">
                <MagneticTechBadge name="Git" icon={SiGit} />
              </div>
            </div>
          </div>

          <DialogHeader className="mt-6">
            <DialogTitle className="text-foreground text-3xl font-bold">
              Featured Projects
            </DialogTitle>
          </DialogHeader>
          <div className="text-muted-foreground/70 mt-4 space-y-3 text-sm">
            {featuredProjects.map(project => (
              <div
                key={project.name}
                className={`block rounded-lg border px-4 py-3 transition-all ${
                  project.private
                    ? 'border-primary/10 hover:border-primary/20 bg-primary/5 hover:bg-primary/10 dark:hover:bg-background/20'
                    : 'border-muted bg-muted cursor-not-allowed opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-foreground font-medium">
                    {project.private ? (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {project.name}
                      </a>
                    ) : (
                      <span>{project.name}</span>
                    )}
                  </span>
                  <FaGithub className="text-muted-foreground text-lg" />
                </div>
                <p className="mt-1 text-xs">{project.description}</p>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
