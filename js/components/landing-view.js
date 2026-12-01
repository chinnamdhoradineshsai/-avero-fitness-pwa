/**
 * AVERO — Redesigned Editorial Landing Experience
 * By RaynTech | Move Better. Grow Stronger.
 *
 * Pure DOM view used both for first-time visitors (Onboarding Step 0)
 * and via the in-app Website Overview (#welcome) route. Preserves Google OAuth
 * login and seamless onboarding transition without modifying router hashes cleanly.
 */

import {
  createAuthPortalCard,
  createGoogleSignInButton,
  openAuthModal
} from "../auth/auth.ui.js";
import { APP_CONFIG } from "../config/app.config.js";
import { createElement } from "../utils/dom.js";

function makeDisplayHeading(tag, parts) {
  const el = createElement(tag, { className: "display-heading" });
  for (const part of parts) {
    if (typeof part === "string") {
      el.append(document.createTextNode(part));
    } else if (part && part.highlight) {
      el.append(createElement("span", { className: "text-lime", text: part.highlight }));
    }
  }
  return el;
}

/**
 * Render the complete dark-charcoal & neon-lime AVERO public website & account switch welcome screen.
 * @param {Object} options
 * @param {() => void} options.onGetStarted
 * @param {boolean} [options.showBackToApp=false]
 * @param {boolean} [options.accountSwitchedNotice=false]
 * @param {"login"|"signup"} [options.initialAuthMode="login"]
 * @param {(res: Object) => void} [options.onAuthenticated]
 * @returns {HTMLElement}
 */
export function renderLandingExperience({
  onGetStarted,
  showBackToApp = false,
  accountSwitchedNotice = false,
  initialAuthMode = "login",
  onAuthenticated
} = {}) {
  const wrapper = createElement("div", { className: "landing-shell" });

  function scrollToSection(id) {
    const target = wrapper.querySelector(`#${id}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function makeNavScrollLink(label, targetId) {
    const link = createElement("a", {
      text: label,
      attrs: { href: `#${targetId}` }
    });
    link.addEventListener("click", (e) => {
      e.preventDefault();
      scrollToSection(targetId);
    });
    return link;
  }

  // ---- 1. Top Studio Header Nav ----
  const navStartBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: showBackToApp ? "Open Dashboard" : "Get Started",
    attrs: { type: "button" }
  });
  navStartBtn.addEventListener("click", onGetStarted);

  const navActions = showBackToApp
    ? [
        createElement("a", {
          className: "btn btn--secondary btn--sm",
          text: "Workouts",
          attrs: { href: "#workouts" }
        }),
        navStartBtn
      ]
    : (() => {
        const navLoginBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Log in",
          attrs: { type: "button", "data-nav-login": "true" }
        });
        navLoginBtn.addEventListener("click", () => {
          openAuthModal({
            initialMode: "login",
            onAuthenticated,
            onContinueLocal: onGetStarted
          });
        });

        const navSignupBtn = createElement("button", {
          className: "btn btn--secondary btn--sm",
          text: "Create Account",
          attrs: { type: "button", "data-nav-signup": "true" }
        });
        navSignupBtn.addEventListener("click", () => {
          openAuthModal({
            initialMode: "signup",
            onAuthenticated,
            onContinueLocal: onGetStarted
          });
        });

        return [navLoginBtn, navSignupBtn, navStartBtn];
      })();

  const topNav = createElement("header", {
    className: "landing-nav",
    children: [
      createElement("div", {
        className: "container landing-nav__inner",
        children: [
          createElement("div", {
            className: "brand",
            children: [
              createElement("img", {
                className: "brand-mark",
                attrs: { src: "./assets/icons/icon-192.svg", alt: "", width: "32", height: "32" }
              }),
              createElement("span", {
                className: "brand-text",
                children: [
                  createElement("span", { className: "brand-name", text: APP_CONFIG.name }),
                  createElement("span", { className: "brand-tagline", text: APP_CONFIG.tagline })
                ]
              })
            ]
          }),
          createElement("nav", {
            className: "landing-nav__links",
            attrs: { "aria-label": "Landing page sections" },
            children: [
              makeNavScrollLink("Features", "avero-features"),
              makeNavScrollLink("Consistency", "avero-story"),
              makeNavScrollLink("How It Works", "avero-how-it-works"),
              makeNavScrollLink("Programs", "avero-programs")
            ]
          }),
          createElement("div", {
            className: "btn-group",
            children: navActions
          })
        ]
      })
    ]
  });

  // ---- 2. Asymmetric 12-Col Hero ----
  const heroPrimaryBtn = createElement("button", {
    className: "btn btn--primary",
    text: showBackToApp ? "Return to Dashboard" : "Get Started — Free Setup",
    attrs: { type: "button" }
  });
  heroPrimaryBtn.addEventListener("click", onGetStarted);

  const heroSecondaryBtn = showBackToApp
    ? createElement("a", {
        className: "btn btn--secondary",
        text: "Browse Exercise Library",
        attrs: { href: "#library" }
      })
    : createGoogleSignInButton({
        label: "Continue with Google",
        className: "btn btn--secondary"
      });

  const heroRightColContent = showBackToApp
    ? [
        createElement("div", {
          className: "photo-frame photo-frame--striped",
          children: [
            createElement("img", {
              attrs: {
                src: "./assets/images/hero-strength.jpg",
                alt: "Athlete preparing for barbell strength training in the AVERO dark studio environment",
                loading: "eager"
              }
            }),
            createElement("span", {
              className: "photo-chip",
              text: "HOME OR GYM · REAL CONSISTENCY"
            })
          ]
        })
      ]
    : [
        createElement("div", {
          className: "auth-hero-stack",
          children: [
            createElement("div", {
              className: "photo-frame photo-frame--striped auth-hero-banner",
              children: [
                createElement("img", {
                  attrs: {
                    src: "./assets/images/hero-strength.jpg",
                    alt: "Athlete preparing for barbell strength training in the AVERO dark studio environment",
                    loading: "eager"
                  }
                }),
                createElement("span", {
                  className: "photo-chip",
                  text: "PERSONALIZED WORKOUTS · PRIVATE PER ACCOUNT"
                })
              ]
            }),
            createAuthPortalCard({
              initialMode: initialAuthMode,
              accountSwitchedNotice,
              onAuthenticated,
              onContinueLocal: onGetStarted
            })
          ]
        })
      ];

  const heroTitle = makeDisplayHeading("h1", [
    "MOVE BETTER. ",
    { highlight: "GROW STRONGER." }
  ]);
  heroTitle.className = "hero-headline";

  const heroSection = createElement("section", {
    className: "landing-hero",
    children: [
      createElement("div", {
        className: "container grid-12",
        children: [
          createElement("div", {
            className: "col-span-7",
            children: [
              createElement("span", {
                className: "eyebrow-studio mb-space-4",
                text: `${APP_CONFIG.name} BY ${APP_CONFIG.company} · PERSONAL TRAINING & HABIT SYSTEM`
              }),
              createElement("div", {
                className: "hero-ghost-wrap",
                children: [
                  createElement("span", {
                    className: "hero-ghost-wordmark",
                    text: APP_CONFIG.name,
                    attrs: { "aria-hidden": "true" }
                  }),
                  heroTitle
                ]
              }),
              createElement("p", {
                className: "page-subtitle mt-space-4 mb-space-6",
                text: "Structured home and gym workouts, step and walking accountability, allergy-safe nutrition guidance, and genuine progress analytics built around your real schedule — zero gimmicks, private by design."
              }),
              createElement("div", {
                className: "btn-group",
                children: [heroPrimaryBtn, heroSecondaryBtn]
              }),
              createElement("div", {
                className: "hero-stats-strip",
                children: [
                  createElement("div", {
                    children: [
                      createElement("span", { className: "hero-stat-item__num", text: "105" }),
                      createElement("span", { className: "hero-stat-item__label", text: "Form-Guided Exercises" })
                    ]
                  }),
                  createElement("div", {
                    children: [
                      createElement("span", { className: "hero-stat-item__num", text: "15M–2H" }),
                      createElement("span", { className: "hero-stat-item__label", text: "Flexible Daily Plans" })
                    ]
                  }),
                  createElement("div", {
                    children: [
                      createElement("span", { className: "hero-stat-item__num", text: "HOME & GYM" }),
                      createElement("span", { className: "hero-stat-item__label", text: "Equipment-Safe Switching" })
                    ]
                  }),
                  createElement("div", {
                    children: [
                      createElement("span", { className: "hero-stat-item__num", text: "OFFLINE PWA" }),
                      createElement("span", { className: "hero-stat-item__label", text: "Local + Supabase Sync" })
                    ]
                  })
                ]
              })
            ]
          }),
          createElement("div", {
            className: "col-span-5",
            children: heroRightColContent
          })
        ]
      })
    ]
  });

  // ---- 3. Full-Width Neon-Lime Ticker Band ----
  const tickerStrip = createElement("div", {
    className: "lime-ticker",
    attrs: { "aria-hidden": "true" },
    children: [
      createElement("div", {
        className: "container lime-ticker__track",
        children: [
          "PERSONALISED WORKOUTS",
          "✦",
          "EXERCISE LIBRARY",
          "✦",
          "WALKING & STEP GOALS",
          "✦",
          "PROGRESS ANALYTICS",
          "✦",
          "ALLERGY-SAFE NUTRITION",
          "✦",
          "CUSTOM ROUTINE BUILDER"
        ].map((item) => createElement("span", { text: item }))
      })
    ]
  });

  // ---- 4. Editorial Story / Consistency Split (Asymmetric 5/7) ----
  const storyHeading = makeDisplayHeading("h2", [
    "DESIGNED AROUND REAL SCHEDULES, ",
    { highlight: "NOT PRESSURE." }
  ]);
  const storySection = createElement("section", {
    className: "landing-section landing-section--alt",
    attrs: { id: "avero-story" },
    children: [
      createElement("div", {
        className: "container grid-12",
        children: [
          createElement("div", {
            className: "col-span-5",
            children: [
              createElement("div", {
                className: "photo-frame photo-frame--striped",
                children: [
                  createElement("img", {
                    attrs: {
                      src: "./assets/images/training-consistency.jpg",
                      alt: "Athletes training consistently together with free weights and plyo boxes in a studio gym",
                      loading: "lazy"
                    }
                  }),
                  createElement("span", {
                    className: "photo-chip",
                    text: "SAFE PROGRESSION · ANY EQUIPMENT"
                  })
                ]
              })
            ]
          }),
          createElement("div", {
            className: "col-span-7 form-stack",
            children: [
              createElement("span", { className: "eyebrow-studio", text: "Why AVERO Works" }),
              storyHeading,
              createElement("p", {
                className: "page-subtitle",
                text: "Whether you have 15 minutes at home with zero gear or an hour at a full commercial gym, AVERO adapts your daily workout split, walking goals, and mobility work honestly without fake streaks or body comparisons."
              }),
              createElement("div", {
                className: "grid-12 mb-0",
                children: [
                  createElement("div", {
                    className: "card col-span-6",
                    children: [
                      createElement("span", { className: "badge", text: "Equipment Safety" }),
                      createElement("h3", { className: "card-title", text: "Home vs Gym Mode" }),
                      createElement("p", {
                        className: "metric-sub",
                        text: "Switch modes anytime without losing your saved home equipment setup or favorite movements."
                      })
                    ]
                  }),
                  createElement("div", {
                    className: "card col-span-6",
                    children: [
                      createElement("span", { className: "badge", text: "Dual Daily Targets" }),
                      createElement("h3", { className: "card-title", text: "Training + Walking" }),
                      createElement("p", {
                        className: "metric-sub",
                        text: "Track today's strength/mobility session alongside your real daily walking goal (`3k / 6k / 10k` steps)."
                      })
                    ]
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });

  // ---- 5. Features & Programs You'll Get (6-Card 12-Col Grid w/ Featured Lime Card) ----
  const FEATURES_DATA = [
    {
      eyebrow: "Adaptive Planning",
      title: "Personalised Workout Plans",
      desc: "Weekly split adapting across Muscle Focus, Weight Loss & Endurance, and 15 min to 5 hour daily windows.",
      featured: false,
      actionText: showBackToApp ? "Open Workouts" : "Set My Plan",
      href: showBackToApp ? "#workouts" : null
    },
    {
      eyebrow: "Featured Core",
      title: "Exercise Library & Form Guides",
      desc: "Explore 46 movements offline with posture diagrams, breathing cues, common mistakes, replacements, and YouTube links.",
      featured: true,
      actionText: showBackToApp ? "Explore Library" : "Explore Library Inside",
      href: showBackToApp ? "#library" : null
    },
    {
      eyebrow: "Daily Movement",
      title: "Walking & Step Tracking",
      desc: "Record steps cleanly with anti-double-counting protection, distance sessions, milestones, and honest sensor disclosure.",
      featured: false,
      actionText: showBackToApp ? "Walking Tracker" : "Set Walking Goal",
      href: showBackToApp ? "#activity" : null
    },
    {
      eyebrow: "Real Records",
      title: "Progress Tracking & Calendar",
      desc: "Weekly, monthly, and yearly analytics plus a rest-day safe completion calendar and full exercise performance logs.",
      featured: false,
      actionText: showBackToApp ? "View Progress" : "Track Progress",
      href: showBackToApp ? "#progress" : null
    },
    {
      eyebrow: "Milestones",
      title: "Achievement System",
      desc: "Unlock transparent consistency milestones based solely on completed workouts and recorded walking days.",
      featured: false,
      actionText: showBackToApp ? "See Achievements" : "Earn Milestones",
      href: showBackToApp ? "#progress" : null
    },
    {
      eyebrow: "Your Way",
      title: "Custom Workout Builder",
      desc: "Compose, reorder, duplicate, and launch your own routines with sets, reps, rest intervals, and equipment safety validation.",
      featured: false,
      actionText: showBackToApp ? "Open Builder" : "Build Routines",
      href: showBackToApp ? "#builder" : null
    }
  ];

  const featuresHeading = makeDisplayHeading("h2", [
    "PROGRAMS & TOOLS ",
    { highlight: "YOU'LL GET" }
  ]);

  const featureCardsGrid = createElement("div", {
    className: "grid-12 mb-0",
    children: FEATURES_DATA.map((item) => {
      const btn = item.href
        ? createElement("a", {
            className: item.featured ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm",
            text: item.actionText,
            attrs: { href: item.href }
          })
        : createElement("button", {
            className: item.featured ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm",
            text: item.actionText,
            attrs: { type: "button" }
          });
      if (!item.href) btn.addEventListener("click", onGetStarted);

      return createElement("article", {
        className: item.featured ? "card card--lime-featured col-span-4" : "card col-span-4",
        children: [
          createElement("span", { className: "badge", text: item.eyebrow }),
          createElement("h3", { className: "card-title", text: item.title }),
          createElement("p", { className: "metric-sub", text: item.desc }),
          createElement("div", { className: "mt-space-4", children: [btn] })
        ]
      });
    })
  });

  // Programs photography spotlight strip inside the features showcase
  const programsHighlight = createElement("div", {
    className: "grid-12 mt-space-4 mb-0",
    attrs: { id: "avero-programs" },
    children: [
      createElement("div", {
        className: "card col-span-6",
        children: [
          createElement("div", {
            className: "photo-frame mb-space-2",
            children: [
              createElement("img", {
                attrs: {
                  src: "./assets/images/equipment-focus.jpg",
                  alt: "Matte black cast-iron dumbbells and kettlebells ready on dark studio gym flooring",
                  loading: "lazy"
                }
              }),
              createElement("span", { className: "photo-chip", text: "ZERO GEAR TO FULL GYM" })
            ]
          }),
          createElement("h3", { className: "card-title", text: "Adaptive Resistance & Recovery" }),
          createElement("p", {
            className: "metric-sub",
            text: "Dedicated Home vs Gym modes plus warm-up, mobility, and active rest routines tailored cleanly to your gear."
          })
        ]
      }),
      createElement("div", {
        className: "card col-span-6",
        children: [
          createElement("div", {
            className: "photo-frame mb-space-2",
            children: [
              createElement("img", {
                attrs: {
                  src: "./assets/images/walking-outdoor.jpg",
                  alt: "Person briskly walking along a park path at golden dusk for everyday step consistency",
                  loading: "lazy"
                }
              }),
              createElement("span", { className: "photo-chip", text: "WALKING + AVERO NUTRITION" })
            ]
          }),
          createElement("h3", { className: "card-title", text: "Everyday Steps, Meals & Hydration" }),
          createElement("p", {
            className: "metric-sub",
            text: "Daily walking targets alongside strictly allergy-filtered balanced food ideas, food journal, and gentle hydration tracking."
          })
        ]
      })
    ]
  });

  const featuresSection = createElement("section", {
    className: "landing-section",
    attrs: { id: "avero-features" },
    children: [
      createElement("div", {
        className: "container form-stack",
        children: [
          createElement("div", {
            className: "page-header mb-0",
            children: [
              createElement("span", { className: "eyebrow-studio", text: "Complete Platform" }),
              featuresHeading,
              createElement("p", {
                className: "page-subtitle",
                text: "Every visual card below maps directly to a live module inside your AVERO workspace — zero filler panels."
              })
            ]
          }),
          featureCardsGrid,
          programsHighlight
        ]
      })
    ]
  });

  // ---- 6. How It Works (4-Step Grid) ----
  const howHeading = makeDisplayHeading("h2", [
    "HOW ",
    { highlight: "AVERO WORKS" }
  ]);

  const HOW_STEPS = [
    {
      num: "01",
      title: "Choose Horizon & Focus",
      desc: "Set a 6-month or 1-year consistency window and choose strength, mobility, endurance, or balanced fitness."
    },
    {
      num: "02",
      title: "Select Equipment & Walking",
      desc: "Pick No Gear, specific Basic items, or Gym Access plus your comfortable daily step target (3k / 6k / 10k)."
    },
    {
      num: "03",
      title: "Train & Log Safely",
      desc: "Follow timed sets with form guides, rest timer, completion sounds, YouTube demos, and quick daily step logging."
    },
    {
      num: "04",
      title: "Track & Own Your Data",
      desc: "Inspect analytics, nutrition preferences, achievements, JSON backups, and optional Google/Supabase cloud sync."
    }
  ];

  const howSection = createElement("section", {
    className: "landing-section landing-section--alt",
    attrs: { id: "avero-how-it-works" },
    children: [
      createElement("div", {
        className: "container form-stack",
        children: [
          createElement("div", {
            className: "page-header mb-0",
            children: [
              createElement("span", { className: "eyebrow-studio", text: "Simple 4-Step Flow" }),
              howHeading
            ]
          }),
          createElement("div", {
            className: "grid-12 mb-0",
            children: HOW_STEPS.map((st) =>
              createElement("article", {
                className: "step-card col-span-6",
                children: [
                  createElement("span", { className: "step-card__num", text: st.num }),
                  createElement("h3", { className: "card-title", text: st.title }),
                  createElement("p", { className: "metric-sub", text: st.desc })
                ]
              })
            )
          })
        ]
      })
    ]
  });

  // ---- 7. Final Call to Action ----
  const ctaPrimaryBtn = createElement("button", {
    className: "btn btn--primary",
    text: showBackToApp ? "Go to My Dashboard" : "Get Started Now",
    attrs: { type: "button" }
  });
  ctaPrimaryBtn.addEventListener("click", onGetStarted);

  const ctaLoginBtn = showBackToApp
    ? createElement("a", {
        className: "btn btn--secondary",
        text: "Open Profile & Sync",
        attrs: { href: "#profile" }
      })
    : createGoogleSignInButton({
        label: "Sign In with Google",
        className: "btn btn--secondary"
      });

  const ctaTitle = makeDisplayHeading("h2", [
    "READY TO START YOUR ",
    { highlight: "OWN PACE?" }
  ]);

  const finalCtaSection = createElement("section", {
    className: "landing-section",
    children: [
      createElement("div", {
        className: "container",
        children: [
          createElement("div", {
            className: "landing-cta-box",
            children: [
              createElement("span", { className: "eyebrow-studio", text: "No Subscriptions · Privacy-First" }),
              ctaTitle,
              createElement("p", {
                className: "page-subtitle",
                text: "Start locally in seconds with full offline PWA access, or connect your private Supabase account to synchronize across devices."
              }),
              createElement("div", {
                className: "btn-group",
                children: [ctaPrimaryBtn, ctaLoginBtn]
              })
            ]
          })
        ]
      })
    ]
  });

  // ---- 8. Footer ----
  const footer = createElement("footer", {
    className: "landing-footer",
    children: [
      createElement("div", {
        className: "container grid-12 mb-0",
        children: [
          createElement("div", {
            className: "col-span-5 form-stack",
            children: [
              createElement("span", { className: "brand-name", text: APP_CONFIG.name }),
              createElement("p", {
                className: "metric-sub",
                text: `${APP_CONFIG.name} by ${APP_CONFIG.company} — ${APP_CONFIG.tagline}. Privacy-first fitness, walking, and nutrition platform built for sustainable habits.`
              }),
              createElement("span", {
                className: "card-meta",
                text: `Version ${APP_CONFIG.version} · Offline-ready Progressive Web App`
              })
            ]
          }),
          createElement("div", {
            className: "col-span-3 form-stack",
            children: [
              createElement("h3", { className: "card-title", text: "Explore" }),
              createElement("div", {
                className: "landing-footer__links",
                children: [
                  makeNavScrollLink("Features", "avero-features"),
                  makeNavScrollLink("Why AVERO", "avero-story"),
                  makeNavScrollLink("How It Works", "avero-how-it-works"),
                  makeNavScrollLink("Programs", "avero-programs")
                ]
              })
            ]
          }),
          createElement("div", {
            className: "col-span-4 form-stack",
            children: [
              createElement("h3", { className: "card-title", text: "Legal & Data Control" }),
              createElement("div", {
                className: "landing-footer__links",
                children: [
                  createElement("a", {
                    text: "Privacy Policy & Safety Notice",
                    attrs: { href: "./privacy/privacy-policy.html" }
                  }),
                  createElement("a", {
                    text: "Terms of Service",
                    attrs: { href: "./privacy/terms-of-service.html" }
                  }),
                  ...(showBackToApp
                    ? [
                        createElement("a", {
                          text: "Backup, Export & Deletion",
                          attrs: { href: "#backup" }
                        })
                      ]
                    : [])
                ]
              })
            ]
          })
        ]
      })
    ]
  });

  wrapper.append(
    topNav,
    heroSection,
    tickerStrip,
    storySection,
    featuresSection,
    howSection,
    finalCtaSection,
    footer
  );
  return wrapper;
}
