import type { ChangeEvent } from "react";
import type { Build } from "src/characters/choices.model";
import type { CharacterClass } from "src/models/class/classes.model";
import { progression } from "src/models/class/progression.model";
import styles from "./character-builder.module.css";

type Settings = Pick<Build, "level" | "land" | "subclass">;

type Props = Settings & {
  cls?: CharacterClass;
  onChange: (patch: Partial<Settings>) => void;
};

export function BuilderLevel({ cls, level, land, subclass, onChange }: Props) {
  const subclasses = cls ? progression.subclasses({ cls, level }) : [];
  const lands = cls ? progression.lands({ cls, level }) : [];
  const label = cls && progression.subclass({ cls, level, subclass });
  const chooseLevel = (event: ChangeEvent<HTMLSelectElement>) => {
    const selected = Number(event.target.value);
    if (progression.isLevel(selected)) onChange({ level: selected });
  };
  const chooseLand = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange({ land: lands.find((option) => option === event.target.value) });
  };
  const chooseSubclass = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange({ subclass: subclasses.find(({ id }) => id === event.target.value)?.id });
  };

  return (
    <>
      <div className={styles.settings}>
        <label className={styles.setting}>
          Character level
          <select className={styles.select} value={level} onChange={chooseLevel}>
            {progression.levels.map((value) => (
              <option key={value} value={value}>
                Level {value}
              </option>
            ))}
          </select>
        </label>
        {subclasses.length > 0 && (
          <label className={styles.setting}>
            Subclass
            <select className={styles.select} value={subclass} onChange={chooseSubclass}>
              {subclasses.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {lands.length > 0 && (
          <label className={styles.setting}>
            Land type
            <select className={styles.select} value={land} onChange={chooseLand}>
              {lands.map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {label && subclasses.length === 0 && <p className={styles.hint}>Includes {label}.</p>}
    </>
  );
}
