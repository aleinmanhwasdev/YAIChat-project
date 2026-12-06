import { Icon } from "./Icon";
import { characterImage, type Character } from "../domain/characters";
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
      {characterImage(character) ? <img src={characterImage(character)} alt="" /> : <Icon name="user" size={20} />}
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
        YAI<span>Chat</span>
      </div>
    </div>
  );
}
