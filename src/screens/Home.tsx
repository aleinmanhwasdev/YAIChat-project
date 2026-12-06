import type { CSSProperties, ReactNode } from "react";
import { characterImage, type Character, type CharacterId } from "../domain/characters";
import { Icon } from "../components/Icon";
export function Home({profile,select,all,children,characters,manage}: {characters: Character[];manage:()=>void;profile:{name:string};select:(id:CharacterId)=>void;all:()=>void;children:ReactNode}) { return <>
<section className="welcome-hero">
                <div className="eyebrow">
                  <span />
                  TU PAUSA FAVORITA DEL DÍA
                </div>
                <p className="greeting">¡Bienvenido, {profile.name}!</p>
                <h1>
                  Un ratito para ti.
                  <br />
                  <em>Una historia por compartir.</em>
                </h1>
                <p className="hero-description">
                  Deja el mundo en pausa. Aquí siempre hay alguien
                  <br className="desktop-break" /> con ganas de escucharte.
                </p>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="art-petal petal-one" />
                  <div className="art-petal petal-two" />
                  <div className="art-petal petal-three" />
                  <span className="art-flower">
                    <Icon name="flower" size={77} />
                  </span>
                  <span className="art-spark">
                    <Icon name="spark" size={30} />
                  </span>
                  <span className="art-spark small">
                    <Icon name="spark" size={17} />
                  </span>
                  <span className="art-chat">
                    <Icon name="chat" size={44} />
                    <Icon name="heart" size={18} />
                  </span>
                  <span className="art-caption">pequeños momentos, grandes historias</span>
                </div>
              </section>
              <section className="characters-section">
                <div className="section-heading">
                  <div>
                    <h2>¿Con quién quieres conversar hoy?</h2>
                    <button className="text-button" onClick={manage}><Icon name="plus" size={16} />Crear o gestionar personajes</button>
                  </div>
                  <span className="section-detail">
                    <Icon name="heart" size={15} />
                    Siempre en buena compañía
                  </span>
                </div>
                <div className="character-grid">
                  {characters.map((character, i) => (
                    <button
                      key={character.id}
                      className={`character-card card-${character.id}`}
                      style={
                        {
                          "--card-theme": character.color,
                          "--card-accent": character.detail,
                          "--card-paper": character.background,
                          animationDelay: `${i * 90}ms`,
                        } as CSSProperties
                      }
                      onClick={() =>
                        select(character.id)
                      }
                    >
                      <div className="character-portrait">
                        <span className="region-badge">
                          <span />
                          {character.region}
                        </span>
                        <div className="portrait-ring" />
                        <div className="portrait-ring inner" />
                        <span className="portrait-motif motif-one">
                          <Icon name={character.motif} size={28} />
                        </span>
                        <span className="portrait-motif motif-two">
                          <Icon name={character.id === "yae" ? "fox" : character.motif} size={18} />
                        </span>
                        {characterImage(character) && <img src={characterImage(character)} alt={`Ilustración de ${character.name}`} />}
                        <span className="element-badge">
                          <Icon name={character.id === "yae" ? "fox" : character.motif} size={20} />
                        </span>
                      </div>
                      <div className="character-card-info">
                        <span className="character-subtitle">{character.subtitle}</span>
                        <h3>{character.name}</h3>
                        <p>{character.description}</p>
                        <span className="card-cta">
                          Un momento con{" "}
                          {character.id === "raiden" ? "la Shogun" : character.name.split(" ")[0]}
                          <span>
                            <Icon name="arrow" size={18} />
                          </span>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
              <section className="recent-section"><div className="section-heading"><div className="heading-inline"><Icon name="chat"/><h2>Historias que continúan</h2></div><button className="text-button" onClick={all}>Ver todas<Icon name="arrow" size={16}/></button></div>{children}</section><footer className="home-footer"><Icon name="leaf" size={16}/><span>YAIChat · Your AI. Your space.</span></footer></>; }
