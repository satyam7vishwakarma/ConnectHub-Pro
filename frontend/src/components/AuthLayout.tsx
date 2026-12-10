
import type { ReactNode } from "react";

import {
  MessageCircle,
  Zap,
  ShieldCheck,
  Users,
  Globe,
  CheckCheck,
  Sparkles,
} from "lucide-react";

import { motion, MotionConfig } from "motion/react";

export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen bg-[#080b14] flex relative overflow-hidden">
        <div className="absolute inset-0 auth-grid pointer-events-none" />

        <div className="absolute top-0 left-0 w-96 h-96 bg-violet-700/15 blur-[130px] rounded-full pointer-events-none" />

        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-700/15 blur-[130px] rounded-full pointer-events-none" />

        <section className="hidden lg:flex lg:w-[53%] relative flex-col justify-between p-12 xl:p-16 border-r border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl shadow-lg shadow-violet-500/20">
              <MessageCircle size={28} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                ConnectHub
                <span className="text-violet-400"> Pro</span>
              </h1>

              <p className="text-xs text-slate-500">
                NEXT-GEN COMMUNICATION
              </p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-xl py-12"
          >
            <div className="inline-flex items-center gap-2 text-xs text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-full px-4 py-2 mb-6">
              <Sparkles size={14} />
              A smarter way to connect
            </div>

            <h2 className="text-5xl xl:text-6xl font-bold leading-tight tracking-tight">
              Conversations.
              <br />
              Collaboration.
              <br />

              <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
                Connected.
              </span>
            </h2>

            <p className="text-slate-400 text-lg mt-5 leading-relaxed">
              One workspace for meaningful conversations,
              instant communication and team collaboration.
            </p>

            <div className="mt-8 bg-white/[0.035] backdrop-blur-xl border border-white/10 rounded-3xl p-5">
              <div className="flex items-center gap-3 pb-4 border-b border-white/5">
                <div className="w-11 h-11 rounded-xl bg-violet-600 flex items-center justify-center font-bold">
                  A
                </div>

                <div>
                  <p className="font-medium">
                    Alex Morgan
                  </p>

                  <p className="text-xs text-emerald-400">
                    ● Online
                  </p>
                </div>

                <span className="ml-auto text-xs text-slate-500">
                  UI Preview
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="bg-white/5 p-3 rounded-2xl rounded-tl-sm text-sm max-w-[85%]">
                  Hey! Ready to build something amazing? 🚀
                </div>

                <div className="ml-auto bg-violet-600/80 p-3 rounded-2xl rounded-tr-sm text-sm max-w-[85%]">
                  Absolutely! Let's get started.

                  <CheckCheck
                    size={15}
                    className="inline ml-2 text-violet-200"
                  />
                </div>

                <div className="flex items-center gap-1">
                  {[0, 1, 2].map((item) => (
                    <motion.span
                      key={item}
                      animate={{
                        opacity: [0.3, 1, 0.3],
                      }}
                      transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        delay: item * 0.2,
                      }}
                      className="w-2 h-2 bg-violet-400 rounded-full"
                    />
                  ))}

                  <span className="text-xs text-slate-500 ml-2">
                    Alex is typing...
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              {[
                { icon: Zap, text: "Real-time messaging" },
                { icon: ShieldCheck, text: "Protected accounts" },
                { icon: Users, text: "Team collaboration" },
                { icon: Globe, text: "Connect anywhere" },
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-2 text-sm text-slate-400"
                >
                  <Icon size={17} className="text-violet-400" />
                  {text}
                </div>
              ))}
            </div>
          </motion.div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} ConnectHub Pro.
            Built for modern communication.
          </p>
        </section>

        <section className="w-full lg:w-[47%] flex items-center justify-center p-5 sm:p-10 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="w-full max-w-md"
          >
            <div className="flex lg:hidden items-center justify-center gap-3 mb-8">
              <div className="p-3 rounded-xl bg-violet-600">
                <MessageCircle size={26} />
              </div>

              <h1 className="text-2xl font-bold">
                ConnectHub
                <span className="text-violet-400"> Pro</span>
              </h1>
            </div>

            {children}
          </motion.div>
        </section>
      </main>
    </MotionConfig>
  );
}
