import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Database,
  FileCheck2,
  LogIn,
  Mic,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/ielts';

interface LandingPageProps {
  bankCount: number;
  topicCount: number;
  submissionCount: number;
  turnLineItemCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onEnterApp: (targetView?: AppView) => void;
}

const HERO_IMG = '/src/assets/images/hero_ielts_studio_1796802826344.jpg';
const RUBRIC_IMG = '/src/assets/images/editorial_rubric_desk_1796802779619.jpg';
const CUE_CARDS_IMG = '/src/assets/images/editorial_cue_cards_1796807311286.jpg';

export function LandingPage({
  bankCount,
  topicCount,
  submissionCount,
  turnLineItemCount,
  user,
  authReady,
  onSignIn,
  onEnterApp,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [rubricImgFailed, setRubricImgFailed] = useState(false);
  const [cueImgFailed, setCueImgFailed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0F172A]">
      {/* Dedicated Standalone Landing Header (Completely Separate from App Workspace Bar) */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            BandCraft 雅思口语
          </a>

          <nav
            aria-label="首页导览"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#475569]"
          >
            <a
              href="#features"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              核心能力
            </a>
            <a
              href="#rubric"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              官方评分 Skill
            </a>
            <a
              href="#architecture"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              实体关系与云端库
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {authReady && !user && (
              <button
                type="button"
                onClick={onSignIn}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#172554] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Google 登录
              </button>
            )}
            <button
              type="button"
              onClick={() => onEnterApp('studio')}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 text-sm font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 1. Hero Section — Full-Viewport Editorial Get-Started Gate */}
        <section
          aria-label="产品介绍首屏"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-10 sm:pb-14"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-8 lg:gap-12 items-stretch">
            {/* Left Typography & Primary Get Started CTA */}
            <div className="flex flex-col justify-between py-2 space-y-8">
              <div className="space-y-5">
                <p className="text-xs sm:text-sm font-medium text-[#172554] tracking-wide">
                  Gemini 4 Live 原生低延迟语音考官 · GitHub 官方四维评分 Skill · Cloud Firestore
                </p>

                <h1 className="font-display text-[clamp(2.3rem,4vw,3.6rem)] font-bold leading-[1.1] tracking-tight text-[#0F172A]">
                  把每一次雅思口语模考，变成可追踪的 Band 8.0 升级账本
                </h1>

                <p className="text-base text-[#475569] leading-relaxed max-w-xl">
                  像真实英国考场一样直接开口对话 Part 1 至 Part 3，一键导入你的当季换题库；每一次提交都以规范实体持久化沉淀逐轮对话明细、四维官方原话引证与 Band 8.0+ 逐句改写。
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onEnterApp('studio')}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
                  >
                    Get Started · 进入模考工作台
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href="#features"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#334155] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
                  >
                    了解工作原理
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs text-[#64748B] pt-4 border-t border-[#E5E7EB]">
                  <span>16kHz / 24kHz 原生低延迟语音</span>
                  <span>1 分钟 Part 2 Cue Card 备考计时</span>
                  <span>每轮提交留存完整逐句明细</span>
                </div>
              </div>
            </div>

            {/* Right Bespoke Oxford Examination Desk Photograph */}
            <div className="relative rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#1E293B] min-h-[300px] lg:min-h-[440px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMG}
                  alt="牛津风格雅思口语考官书桌，配有黄铜麦克风与 Part 1-3 英文话题卡"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#172554] to-[#0F172A] text-white">
                  <Mic className="w-10 h-10 mb-3 opacity-80" />
                  <p className="font-display text-xl font-semibold">
                    Oxford Speaking Examination Studio
                  </p>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs text-white/80 font-mono">
                    LIVE EXAMINATION ROOM · PART 1 / 2 / 3
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    英式 / 国际考官实时语音追问 · 支持自然打断
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-white/90 whitespace-nowrap">
                  Band 5.0–9.0
                </span>
              </div>
            </div>
          </div>

          {/* 2. Full-Width 4-Column Quantitative Proof Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-5 border-t border-b border-[#E5E7EB] py-6">
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F172A]">
                {bankCount} 套 / {topicCount} 题
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                内置当季高频题库并支持无限扩展导入
              </div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#172554]">
                4 × 25%
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                FC · LR · GRA · P 官方均权与 0.5 分进位
              </div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0F172A]">
                {submissionCount} 次提交
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                已沉淀 {turnLineItemCount} 条逐轮对话明细记录
              </div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#9F1239]">
                Firestore
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                真实云端数据库 · 五层规范化实体子集合
              </div>
            </div>
          </div>
        </section>

        {/* 3. Core Capabilities & Editorial Showcase (Asymmetric Bento) */}
        <section
          id="features"
          aria-label="核心能力与评分引擎"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10"
        >
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#64748B]">
              完整备考闭环 · 从换题季导入到考官实景评分
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              四个核心模块，精准还原雅思口语考场与评分案头
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Card 01: Live Voice Engine */}
            <article className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-mono font-semibold text-[#172554]">01</span>
                  <span>实时语音对话引擎</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  Gemini 4 Live 原生低延迟英式考官
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  告别传统“录音 → 转文字 → 等 TTS 播报”的割裂感。考官直接监听你的实时语音流，根据作答细节即时追问，并在你开口补充时自然停顿；Part 2 环节配备官方 Cue Card 与 1 分钟备考倒计时草稿板。
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F1F5F9]">
                <span className="text-xs text-[#64748B]">
                  支持 Zephyr / Kore / Puck / Charon 四种考官声线
                </span>
                <button
                  type="button"
                  onClick={() => onEnterApp('studio')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554] hover:underline"
                >
                  进入实景模考室
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* Card 02: GitHub Rubric Skill + Oxford Desk Visual */}
            <article
              id="rubric"
              className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="h-44 sm:h-48 bg-[#E2E8F0] overflow-hidden">
                {!rubricImgFailed ? (
                  <img
                    src={RUBRIC_IMG}
                    alt="牛津学术评估笔记本、自动铅笔与复古黄铜秒表"
                    referrerPolicy="no-referrer"
                    onError={() => setRubricImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#172554] text-white">
                    <FileCheck2 className="w-8 h-8 opacity-80" />
                  </div>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#172554]">02</span>
                    <span>GitHub 开源评分 Skill</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    对齐官方 Band 5–9 的透明评分规则
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    内置 kevin0818-lxd/ielts-speaking-coach 等开源仓库的 SKILL.md，支持标准官方、严格压分与教练鼓励三种口径。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterApp('skill')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554] hover:underline self-start"
                >
                  查看完整 SKILL.md 细则
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* Card 03: Seasonal Topic Bank Importer + Cue Cards Visual */}
            <article className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col">
              <div className="h-44 sm:h-48 bg-[#E2E8F0] overflow-hidden">
                {!cueImgFailed ? (
                  <img
                    src={CUE_CARDS_IMG}
                    alt="牛津深蓝压印 IELTS Speaking Part 2 英文话题卡与钢笔"
                    referrerPolicy="no-referrer"
                    onError={() => setCueImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#0F172A] text-white">
                    <BookOpen className="w-8 h-8 opacity-80" />
                  </div>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#172554]">03</span>
                    <span>当季换题库导入工作台</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    粘贴原始题单，一键生成结构化题库
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    直接粘贴 PDF 或文档里的当季 Part 1 / 2 / 3 原始题单，AI 自动抽取 Cue Card 要点与地道搭配；也支持标准 JSON 导入与手工建题。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterApp('topics')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554] hover:underline self-start"
                >
                  进入题库导入工作台
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* Card 04: Normalized Relational Data Model Showcase */}
            <article
              id="architecture"
              className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-mono font-semibold text-[#172554]">04</span>
                  <span>规范化实体关系与云端提交明细</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  每一份口语提交，都具备完整的实体血缘与逐轮明细
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  基于真实 Firebase Firestore 子集合模型构建，拒绝黑盒打分。每次模考提交严格关联所属题库集与题目，拆解记录每一轮对话的字数、填充词审计、四维原话引证与 Band 8.0+ 句式精修。
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-4">
                <div className="space-y-1">
                  <div className="font-mono text-xs font-semibold text-[#172554]">
                    TopicBank (1) → Topic (N)
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    题库集（bankId）管理当季官方或导入题单，向下关联多道 Part 1/2/3 题目。
                  </p>
                </div>
                <div className="space-y-1 sm:border-l sm:border-[#E5E7EB] sm:pl-3">
                  <div className="font-mono text-xs font-semibold text-[#172554]">
                    Topic (1) → Submission (N)
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    每次模考生成不可变 submissionId，记录考官声线、目标分、耗时与四维总分。
                  </p>
                </div>
                <div className="space-y-1 sm:border-l sm:border-[#E5E7EB] sm:pl-3">
                  <div className="font-mono text-xs font-semibold text-[#9F1239]">
                    Submission (1) → Turns (N)
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    独立子集合存储逐轮对话（TurnLineItem）、四维细则与 Band 8.0+ 精修清单。
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F1F5F9]">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Database className="w-3.5 h-3.5 text-[#172554]" />
                  Google 登录后自动同步至个人专属 Firestore 云端库
                </span>
                <button
                  type="button"
                  onClick={() => onEnterApp('history')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554] hover:underline"
                >
                  查看提交明细档案
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* 4. Closing Editorial Get Started Band */}
        <section
          aria-label="开始模考引导"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-14"
        >
          <div className="bg-[#172554] text-white rounded-xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-mono text-white/75">
                READY FOR YOUR NEXT BAND JUMP
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                准备好了吗？点击 Get Started 进入你的专属雅思口语考场
              </h2>
              <p className="text-sm text-white/80 leading-relaxed">
                5 分钟完成第一场实时考官对话诊断，获取四维官方评分、逐轮填充词审计与 Band 8.0 升级示范。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onEnterApp('studio')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Get Started · 立即开始
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>BandCraft 雅思口语模考室</span>
          <span>
            四维评分标准参考 GitHub 开源项目 kevin0818-lxd/ielts-speaking-coach 及官方 IELTS Speaking Band Descriptors
          </span>
        </div>
      </footer>
    </div>
  );
}
