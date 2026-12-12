"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Film,
  CodeXml,
  Mail,
  Map,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { content } from "@/lib/world/content";
import { boothAt, ipRoute } from "@/lib/world/merchandise";
import { careerEntries } from "@/lib/world/career";
import {
  featureStories,
  place,
  projectRoute,
  storyAt,
  storyRoute,
  webImage,
  type Project,
  type Route,
} from "@/lib/world/guide";

type Props = {
  ready: boolean;
  container: HTMLElement | null;
  close: () => void;
  drive: () => void;
  open: (target: Route, replace?: boolean) => void;
  back: string;
};
function ProjectLinks({ project: p }: { project: Project }) {
  return (
    <>
      {p.attribution && <p className="project-credit">{p.attribution}</p>}
      {(p.url || p.repo) && (
        <div className="project-links">
          {p.url && (
            <a href={p.url} target="_blank" rel="noreferrer">
              {p.cta}
              <ArrowUpRight size={16} />
            </a>
          )}
          {p.repo && (
            <a href={p.repo} target="_blank" rel="noreferrer">
              <CodeXml size={15} /> 源代码
            </a>
          )}
        </div>
      )}
    </>
  );
}
export function Screening({
  container,
  project,
  ready,
  drive,
  open,
  close,
  back,
  parent,
}: Props & { project: Project; parent?: Route }) {
  const items = content.projects.filter((p) => p.category === project.category);
  const index = items.indexOf(project);
  const story = careerEntries.find((e) => e.id === featureStories[project.id]);
  function select(d: number) {
    open(projectRoute(items[(index + items.length + d) % items.length]), true);
  }
  const learn = project.category === "learn";
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        container={container}
        anchored
        className="showcase-ui"
        showCloseButton={false}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest("select")) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            select(e.key === "ArrowRight" ? 1 : -1);
          }
          if (e.code === "KeyM" && !e.repeat) {
            e.preventDefault();
            if (parent === "map") close();
            else open("map");
          }
        }}
      >
        <div className="showcase-top">
          <button className="showcase-exit" onClick={close}>
            <ArrowLeft size={17} />
            {back}
          </button>
          {parent !== "map" && (
            <button onClick={() => open("map")} aria-label="从展台打开地图">
              <Map size={17} />
              地图
            </button>
          )}
          {ready && back !== "回到片场" && (
            <button aria-label="回到片场" onClick={drive}>
              <X size={19} />
            </button>
          )}
        </div>
        {!ready && (
          <div className="flat-poster">
            {project.image ? (
              <img src={webImage(project.image)} alt={project.title + "实际页面"} />
            ) : (
              <strong>{project.features[0]}</strong>
            )}
          </div>
        )}
        <div className="showcase-detail">
          <div className="showcase-copy" key={project.id} aria-live="polite">
            <small>{project.status}</small>
            <DialogTitle className="showcase-title">{project.title}</DialogTitle>
            <DialogDescription className="showcase-description">
              {project.description}
            </DialogDescription>
            {project.id === "card-ip" && (
              <div className="merch-links">
                <b>影视 IP 衍生展区</b>
                <div>
                  {(["cards", "toys"] as const).map((id) => (
                    <button
                      key={id}
                      onClick={() => (boothAt(parent)?.id === id ? close() : open(ipRoute(id)))}
                    >
                      {id === "cards" ? "卡牌工坊" : "玩具门店"} ↗
                    </button>
                  ))}
                </div>
              </div>
            )}
            {story && (
              <button
                className="related"
                onClick={() =>
                  storyAt(parent)?.id === story.id ? close() : open(storyRoute(story.index))
                }
              >
                <BriefcaseBusiness size={18} />
                <span>
                  <small>{story.year} · 履历长廊</small>我负责了什么
                </span>
                <ArrowRight size={16} />
              </button>
            )}
            <ProjectLinks project={project} />
            <ul>
              {project.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {learn && (
              <details className="teaching-shelf">
                <summary>全部课程与学习资料</summary>
                {content.teaching.map((t) => (
                  <a key={t.id} href={t.href} target="_blank" rel="noreferrer">
                    {t.title}
                    <small>{"meta" in t ? t.meta : t.subtitle}</small>
                    {"attribution" in t && <small>{t.attribution}</small>}
                  </a>
                ))}
              </details>
            )}
            {!learn && (
              <button className="inquiry" onClick={() => open("about")}>
                <Mail size={15} /> 和我聊聊这个项目
              </button>
            )}
          </div>
          <div className="showcase-nav">
            <button aria-label="上一项作品" onClick={() => select(-1)}>
              <ChevronLeft />
            </button>
            <label>
              <span>
                {learn ? "课程与工具" : "作品放映场"}　{index + 1} / {items.length} ▾
              </span>
              <select
                aria-label="选择展台内容"
                value={project.id}
                onChange={(e) =>
                  open(projectRoute(items.find((p) => p.id === e.target.value)!), true)
                }
              >
                {items.map((p, i) => (
                  <option key={p.id} value={p.id}>
                    {i + 1} · {p.title}
                  </option>
                ))}
              </select>
            </label>
            <button aria-label="下一项作品" onClick={() => select(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Profile() {
  const email = content.contacts.find((item) => item.id === "email")!;
  const github = content.contacts.find((item) => item.id === "github")!;
  return (
    <div className="place-content profile-content">
      <div className="profile-bio">
        <img
          src="/world/guannan-cover.jpg"
          width="1122"
          height="1122"
          alt="李冠南的 PORTRAIT 杂志封面照"
        />
        <div>
          <h3>李冠南</h3>
          <p>{content.identity.roles[0]} · 浙江横店</p>
          <p>从产品、影院到生成式 AI 应用。</p>
        </div>
      </div>
      <p>
        我做过影城直播、IP 衍生品和文旅平台。现在关注剧组如何把 AI
        用到具体工作里。如果你也在做影视工具，欢迎带着一个场景来聊。
      </p>
      <div className="profile-links">
        <a href={email.href}>
          <Mail size={17} />
          给我写信
        </a>
        <a href={github.href} target="_blank" rel="noreferrer">
          <CodeXml size={17} /> GitHub
        </a>
        <a href="https://piguannan.com/classic/" target="_blank" rel="noreferrer">
          经典主页 ↗
        </a>
      </div>
      <p className="email-address">{email.value}</p>
      <div className="wechat-card">
        <img loading="lazy" src="/world/wechat-qr.png" alt="公众号 π·冠南 二维码" />
        <p>
          公众号「π·冠南」<small>AI · 认知 · 影视</small>
        </p>
      </div>
      <details className="skill-details">
        <summary>能力与工具</summary>
        {content.skills.map((s) => (
          <div key={s.id}>
            <strong>{s.title}</strong>
            <p>{s.items.join(" · ")}</p>
          </div>
        ))}
      </details>
      <details className="world-credits">
        <summary>关于这个世界与开源致谢</summary>
        <p>
          场景源自我的个人经历与项目。车身和轮毂为片场定制的风格化模型。树叶纹理来自 Bruno Simon 的
          MIT 开源作品。三维渲染与物理模拟使用 Three.js 和 Rapier。
        </p>
        <a href="/world/BRUNO-MIT-LICENSE.txt" target="_blank" rel="noreferrer">
          查看资源许可 ↗
        </a>
      </details>
    </div>
  );
}

export type LabMark = { tab: string; scroll: number; focus?: string };
export function Collection({
  container,
  ready,
  route,
  project,
  close,
  back,
  drive,
  open,
  mark,
}: Props & { route: Route; project?: Project; mark: RefObject<LabMark> }) {
  const lab = route === "lab";
  const [tab, setTab] = useState(mark.current.tab);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lab) return;
    const el = list.current;
    if (!el) return;
    const action = requestAnimationFrame(() => {
      el.scrollTop = mark.current.scroll;
      el.querySelector<HTMLButtonElement>('[data-project="' + mark.current.focus + '"]')?.focus({
        preventScroll: true,
      });
    });
    return () => cancelAnimationFrame(action);
  }, [lab, mark]);
  const name = project?.title ?? place(lab ? "lab" : "about").name;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        container={container}
        className="world-dialog content-dialog"
        showCloseButton={false}
      >
        <div className="world-dialog-top">
          <span>{project ? place(project.category).name : lab ? "GITHUB LAB" : "PI GUANNAN"}</span>
          <button aria-label="关闭内容，继续探索" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <DialogTitle className="world-dialog-title">{name}</DialogTitle>
        <DialogDescription className="world-dialog-description">
          {project?.status ??
            (lab ? "挑个游戏，或到仓库看看它是怎么做的。" : content.identity.philosophy)}
        </DialogDescription>
        <div
          className="content-scroll"
          ref={list}
          onScroll={(e) => {
            if (lab) mark.current.scroll = e.currentTarget.scrollTop;
          }}
        >
          {route === "about" && <Profile />}
          {lab && (
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(String(v));
                mark.current = { tab: String(v), scroll: 0 };
              }}
            >
              <TabsList className="studio-tabs">
                <TabsTrigger value="projects">游戏与实验</TabsTrigger>
                <TabsTrigger value="repositories">
                  全部仓库 · {content.repositories.length}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="projects">
                <div className="studio-projects">
                  {content.projects
                    .filter((p) => p.category === "lab")
                    .map((p) => (
                      <button
                        key={p.id}
                        data-project={p.id}
                        onClick={() => {
                          mark.current.focus = p.id;
                          open(projectRoute(p));
                        }}
                      >
                        {p.image && (
                          <img loading="lazy" src={webImage(p.image)} alt={p.title + "实际页面"} />
                        )}
                        <div>
                          <small>{p.status}</small>
                          <strong>{p.title}</strong>
                          <p>{p.description}</p>
                          <span>
                            查看项目 <ArrowUpRight size={15} />
                          </span>
                        </div>
                      </button>
                    ))}
                </div>
              </TabsContent>
              <TabsContent value="repositories">
                <div className="repo-list">
                  <small>收录于 {content.sourceDate}</small>
                  {content.repositories.map((r) => (
                    <a key={r.name} href={r.url} target="_blank" rel="noreferrer">
                      <strong>
                        {r.name === "-" ? "既要又要还要" : r.name} <ArrowUpRight size={15} />
                      </strong>
                      <p>{r.description}</p>
                      <small>
                        {r.language} · 更新于 {r.updated}
                      </small>
                    </a>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          )}
          {project && (
            <div className="project-file">
              {project.image && (
                <img src={webImage(project.image)} alt={project.title + "实际页面"} />
              )}
              <p>{project.description}</p>
              <ul>
                {project.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <ProjectLinks project={project} />
              {project.category === "radar" && (
                <button className="inquiry" onClick={() => open("about")}>
                  <Mail size={15} />
                  聊聊影视 AI 合作
                </button>
              )}
              {project.category === "lab" && back !== "返回游戏厅" && (
                <button className="inquiry" onClick={() => open("lab")}>
                  <Film size={16} />
                  逛逛游戏厅
                </button>
              )}
            </div>
          )}
        </div>
        <div className="panel-footer">
          <button className="back-to-world" onClick={close}>
            <ArrowLeft size={16} />
            {back}
          </button>
          {ready && back !== "回到片场" && (
            <button onClick={drive}>
              继续驾驶
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
