# 🐾 PawMatch

**Tinder cho người nuôi thú cưng** – desktop app giúp bạn quẹt để tìm người nuôi cùng loài / cùng sở thích,
match, nhắn tin và hẹn nhau cùng đi chơi với các boss. Có chatbot AI **PawPal** hỗ trợ.

> Trạng thái: **khung dự án** – app shell, điều hướng, chatbot PawPal, design system, test và CI đã chạy; các tính năng
> nằm ở dạng placeholder có TODO, chia theo nhánh trong [`docs/TEAM.md`](docs/TEAM.md).

## Bắt đầu
```bash
npm install
cp .env.example .env    # điền ANTHROPIC_API_KEY để PawPal dùng Claude (không điền vẫn chạy offline)
npm run dev             # mở desktop app
```

## Test
```bash
npm test          # unit (Vitest)
npm run test:e2e  # e2e trên Electron (Playwright)
npm run test:all  # typecheck + lint + unit + e2e
```

## Vibe coding setup
| Thành phần | Vị trí |
|---|---|
| Luật & phương pháp phát triển | [`CLAUDE.md`](CLAUDE.md) |
| Skills | [`.claude/skills/`](.claude/skills) – `new-feature`, `ui-component`, `write-tests`, `electron-ipc` |
| MCP servers | [`.mcp.json`](.mcp.json) – GitHub, Playwright, Context7, Stitch |
| Design system (Stitch) | [`docs/DESIGN.md`](docs/DESIGN.md) + [`src/styles/tokens.css`](src/styles/tokens.css) |
| Phân công & nhánh | [`docs/TEAM.md`](docs/TEAM.md) |
| CI | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

## Tech stack
Electron · React 19 · TypeScript · Vite · Anthropic SDK · Vitest · Playwright
