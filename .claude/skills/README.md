# Скіли для візуалу й анімації

Скіли сторонніх авторів, усі під MIT. Ліцензії лежать у `_licenses/`. Claude Code підхоплює їх, коли працює в цьому репозиторії.

| Джерело | Скіли | Про що |
|---|---|---|
| [lottiefiles/motion-design-skill](https://github.com/lottiefiles/motion-design-skill) | `motion-design` | Принципи моушн-дизайну: таймінг, easing, хореографія, принципи Діснея |
| [emilkowalski/skill](https://github.com/emilkowalski/skill) | `animate`, `animation-performance`, `animation-vocabulary`, `apple-design`, `emil-design-eng`, `find-animation-opportunities`, `improve-animations`, `review-animations`, `remove-animations`, `mobile-native` | Анімації інтерфейсу від Еміля Ковальського: як будувати, перевіряти, прибирати зайве, тримати 60 fps, як зробити веб «рідним» на телефоні |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) (офіційний) | `gsap-core`, `gsap-timeline`, `gsap-react`, `gsap-plugins`, `gsap-scrolltrigger`, `gsap-utils`, `gsap-performance`, `gsap-frameworks` | Анімації на GSAP: таймлайни, SVG-морфінг, SplitText, React |
| [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) | `threejs-*` (13 скілів) | 3D у браузері: сцена, світло, матеріали, шейдери, постобробка, анімація, React Three Fiber, продуктивність |

| [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) | `apple-hig` (в оригіналі `apple-design`; перейменовано, бо це ім'я вже має скіл Еміля) | Огляд інтерфейсу за Apple Human Interface Guidelines: доступність, типографіка, колір, розкладка, жести, стиль «ретро/скевоморфізм» (`references/heritage.md`), ігри (`designing-for-games.md`). 123 сторінки HIG у `references/hig/`. Скрипт оновлення `pull-hig.mjs` не копіювали |

| [MengTo/Skills](https://github.com/MengTo/Skills) | `illustration-halftone-line`, `illustration-ink-sketch`, `illustration-vintage-emblem` | Ілюстрації в SVG вручну: опис стилю, seed-штрих, растр і штриховка, перевірка (`lint.mjs`) і цикл «рендер → критика» (`render.mjs` потребує локального Playwright). Для нас — метод для гравюри й штриховки на плані міста. Демо-сторінки не копіювали |

Власні скіли проєкту:

| Скіл | Про що |
|---|---|
| `city-plan` | План міста Порт-Аурум: анатомія коду, стиль кожної епохи й влади, техніки органічних ліній, правила підписів і зон, перевірка `scripts/plan-check.js` (вставити в браузер на відкритій карті) |

Скопійовано 3 листопада 2026 року; `apple-hig`, `illustration-*` і `city-plan` — 9 грудня 2026 року.
