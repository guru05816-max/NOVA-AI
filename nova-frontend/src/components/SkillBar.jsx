export default function SkillBar({ name, level }) {
  return (
    <div className="skill-bar">
      <div className="skill-bar-head">
        <span>{name}</span>
        <span className="skill-bar-pct">{level}%</span>
      </div>
      <div className="skill-bar-track">
        <div
          className="skill-bar-fill"
          style={{ width: `${level}%` }}
        />
      </div>
    </div>
  );
}
