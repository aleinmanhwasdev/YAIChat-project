import { Icon } from "./Icon";
import type { Character } from "../domain/characters";
export function Avatar({
  character,
  size = "normal",
}: {
  character: Character;
  size?: "small" | "normal" | "large";
}) {
  return (
    <span
      className={`avatar avatar-${character.id} ${size}`}
      style={{ background: character.color }}
    >
      <img src={`/characters/${character.id}-avatar.png`} alt="" />
    </span>
  );
}
export function Brand({ large = false }: { large?: boolean }) {
  return (
    <div className={`brand ${large ? "brand-large" : ""}`}>
      <span className="brand-symbol">
        <Icon name="chat" size={25} />
        <span>
          <Icon name="spark" size={15} />
        </span>
      </span>
      <div>
        Genshin<span>Chat</span>
      </div>
    </div>
  );
}
