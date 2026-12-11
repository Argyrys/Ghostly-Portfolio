import { useMemo } from "react";
import type { Skill, SkillGroup } from "../data";

type Props = {
  groups: SkillGroup[];
  activeSkill: Skill | null;
  focusedGroup: string | null;
  onSkill: (skill: Skill) => void;
  onGroup: (groupId: string | null) => void;
};

const CENTER = { x: 500, y: 310 };
const HUB_RADIUS = 196;

type Node = { skill: Skill; x: number; y: number };
type Cluster = {
  group: SkillGroup;
  hub: { x: number; y: number };
  angle: number;
  nodes: Node[];
};

export default function SkillConstellation({
  groups,
  activeSkill,
  focusedGroup,
  onSkill,
  onGroup,
}: Props) {
  const clusters = useMemo<Cluster[]>(() => {
    return groups.map((group, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / groups.length;
      const hub = {
        x: CENTER.x + Math.cos(angle) * HUB_RADIUS,
        y: CENTER.y + Math.sin(angle) * HUB_RADIUS,
      };
      const count = group.skills.length;
      const spread = Math.PI * 0.72;
      const nodes = group.skills.map((skill, nodeIndex) => {
        const t = count === 1 ? 0.5 : nodeIndex / (count - 1);
        const nodeAngle = angle + (t - 0.5) * spread;
        const radius = 64 + (nodeIndex % 2) * 34;
        return {
          skill,
          x: hub.x + Math.cos(nodeAngle) * radius,
          y: hub.y + Math.sin(nodeAngle) * radius,
        };
      });
      return { group, hub, angle, nodes };
    });
  }, [groups]);

  const activeGroup = activeSkill
    ? groups.find((group) => group.skills.includes(activeSkill))
    : null;

  function labelAnchor(x: number, y: number) {
    const dx = x - CENTER.x;
    const dy = y - CENTER.y;
    if (Math.abs(dx) < 40) return { anchor: "middle" as const, dy: dy < 0 ? -18 : 26 };
    return { anchor: dx > 0 ? ("end" as const) : ("start" as const), dy: 4 };
  }

  return (
    <div className="constellation">
      <svg
        viewBox="0 0 1000 620"
        className="constellation__svg"
        role="img"
        aria-label="Interactive constellation of skills grouped by category. The same skills are available as buttons below."
      >
        <defs>
          <radialGradient id="coreGlow">
            <stop offset="0%" stopColor="#65E0FF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#8D7CFF" stopOpacity="0.05" />
          </radialGradient>
        </defs>

        {/* Radial structure lines */}
        {clusters.map((cluster) => {
          const dimmed = focusedGroup !== null && focusedGroup !== cluster.group.id;
          return (
            <line
              key={`radial-${cluster.group.id}`}
              x1={CENTER.x}
              y1={CENTER.y}
              x2={cluster.hub.x}
              y2={cluster.hub.y}
              className={`const-edge const-edge--radial ${dimmed ? "is-dimmed" : ""}`}
              stroke={cluster.group.accent}
            />
          );
        })}

        {/* Hub → skill edges */}
        {clusters.map((cluster) => {
          const dimmed = focusedGroup !== null && focusedGroup !== cluster.group.id;
          const lit = activeGroup?.id === cluster.group.id;
          return cluster.nodes.map((node) => (
            <line
              key={`edge-${cluster.group.id}-${node.skill.name}`}
              x1={cluster.hub.x}
              y1={cluster.hub.y}
              x2={node.x}
              y2={node.y}
              className={`const-edge ${dimmed ? "is-dimmed" : ""} ${lit ? "is-lit" : ""}`}
              stroke={cluster.group.accent}
            />
          ));
        })}

        {/* Core */}
        <g className="const-core" transform={`translate(${CENTER.x} ${CENTER.y})`}>
          <circle r="46" fill="url(#coreGlow)" className="const-core__halo" />
          <circle r="14" className="const-core__dot" />
          <circle r="24" className="const-core__ring" />
        </g>

        {/* Clusters */}
        {clusters.map((cluster) => {
          const dimmed = focusedGroup !== null && focusedGroup !== cluster.group.id;
          const lit = activeGroup?.id === cluster.group.id;
          const focused = focusedGroup === cluster.group.id;
          const anchor = labelAnchor(cluster.hub.x, cluster.hub.y);

          return (
            <g key={cluster.group.id} className={`const-cluster ${dimmed ? "is-dimmed" : ""}`}>
              <g transform={`translate(${cluster.hub.x} ${cluster.hub.y})`}>
                <g
                  className="const-float"
                  style={{ animationDelay: `${(cluster.hub.x % 7) * 0.3}s` }}
                >
                  <circle
                    r="20"
                    className={`const-hit ${focused ? "is-focused" : ""}`}
                    fill="transparent"
                    role="button"
                    tabIndex={0}
                    aria-label={`Focus ${cluster.group.title} skills`}
                    aria-pressed={focused}
                    onClick={() => onGroup(focused ? null : cluster.group.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onGroup(focused ? null : cluster.group.id);
                      }
                    }}
                  />
                  <circle
                    r={lit ? 11 : 8}
                    className={`const-hub ${lit ? "is-lit" : ""}`}
                    fill={cluster.group.accent}
                  />
                  <circle r="16" className="const-hub-ring" stroke={cluster.group.accent} />
                </g>
                <text
                  x={anchor.anchor === "middle" ? 0 : anchor.anchor === "end" ? -26 : 26}
                  y={anchor.dy}
                  textAnchor={anchor.anchor}
                  className={`const-hub-label ${lit ? "is-lit" : ""}`}
                >
                  {cluster.group.title}
                </text>
              </g>

              {cluster.nodes.map((node, nodeIndex) => {
                const isActive = activeSkill?.name === node.skill.name;
                return (
                  <g key={node.skill.name} transform={`translate(${node.x} ${node.y})`}>
                    <g
                      className="const-float"
                      style={{ animationDelay: `${(nodeIndex * 0.4 + cluster.hub.x) % 3}s` }}
                    >
                      <circle
                        r="15"
                        fill="transparent"
                        className="const-hit"
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.skill.name} — ${cluster.group.title}`}
                        onMouseEnter={() => onSkill(node.skill)}
                        onFocus={() => onSkill(node.skill)}
                        onClick={() => onSkill(node.skill)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onSkill(node.skill);
                          }
                        }}
                      />
                      <circle
                        r={isActive ? 10 : 6}
                        className={`const-node ${isActive ? "is-active" : ""}`}
                        fill={cluster.group.accent}
                      />
                      {isActive && <circle r="17" className="const-node-halo" stroke={cluster.group.accent} />}
                    </g>
                    {isActive && (
                      <text x="0" y="-26" textAnchor="middle" className="const-node-label">
                        {node.skill.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
