'use client';

import { useState } from 'react';
import styles from "./page.module.scss";
import ChatModal from "@/components/ChatModal";

export default function Home() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.leftGroup}>
          <div className={styles.logo}>
            <span className={styles.logoText}>CHATDr</span>
          </div>
          <nav className={styles.nav}>
            <a href="#support">Support</a>
            <a href="#contact">Contact us</a>
          </nav>
        </div>
        <div className={styles.authButtons}>
          <button className={styles.signUpBtn}>Sign up</button>
          <button className={styles.logInBtn}>Log in</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.content}>
          <div className={styles.hero}>
            <p className={styles.subtitle}>
              <span className={styles.icon}>🩺</span> Your Personal AI Medical Assistant
            </p>
            <h1 className={styles.title}>
              Welcome to <span className={styles.brand}>CHATDr</span>
            </h1>
            <p className={styles.description}>
              Your gateway to Smarter Healthcare decisions driven by Artificial Intelligence. Get Started Today!
            </p>
            <div className={styles.actions}>
              <button className={styles.primaryBtn}>GET STARTED</button>
              <button 
                className={styles.secondaryBtn}
                onClick={() => setIsChatOpen(true)}
              >
                CHECK SYMPTOMS
              </button>
              <button className={styles.tertiaryBtn}>
                <span className={styles.femIcon}>♀</span> Feminine AI
              </button>
            </div>
          </div>

          <div className={styles.features}>
            <div className={styles.feature}>
              <div className={styles.featureImage}>
                <div className={styles.placeholder}>👨‍⚕️</div>
              </div>
              <p>ChatDr delivers health tips & actionable insights</p>
            </div>

            <div className={styles.feature}>
              <div className={styles.featureImage}>
                <div className={styles.placeholder}>👩‍⚕️</div>
              </div>
              <p>Input symptoms & receive instant guidance</p>
            </div>

            <div className={styles.feature}>
              <div className={styles.featureImage}>
                <div className={styles.placeholder}>🔬</div>
              </div>
              <p>Upload medical test results to receive insights</p>
            </div>
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        <p className={styles.trust}>
          Trusted by <strong>200K+ Users</strong> across Nigeria and <strong>Teams</strong> like
        </p>
        <div className={styles.partners}>
          {[
            { name: "AWS", slug: "amazonaws" },
            { name: "Microsoft", slug: "microsoft" },
            { name: "GitHub", slug: "github" },
            { name: "MongoDB", slug: "mongodb" },
            { name: "Notion", slug: "notion" },
            { name: "Atlassian", slug: "atlassian" },
            { name: "LinkedIn", slug: "linkedin" },
            { name: "W&B", slug: "weightsandbiases" },
            { name: "Stripe", slug: "stripe" },
            // Placeholder for Atlas – using MongoDB mark
            { name: "Atlas", slug: "mongodb" },
          ].map((p) => (
            <img
              key={p.name}
              className={styles.partnerLogo}
              src={`https://cdn.simpleicons.org/${p.slug}/9e9e9e`}
              alt={`${p.name} logo`}
              loading="lazy"
            />
          ))}
        </div>
      </footer>

      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </div>
  );
}
