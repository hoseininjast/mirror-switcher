<p align="center">
  <img src="https://raw.githubusercontent.com/hoseininjast/mirror-switcher/main/docs/logo.svg" alt="mirror-switcher logo" width="112" height="112">
</p>

<h1 align="center">mirror-switcher</h1>

<p align="center" dir="rtl">
  <b>با یک دستور، npm، yarn، pnpm، pip، composer، داکر و apt را روی میرورهایی بگذارید که از اینترنت شما کار می‌کنند.</b><br>
  ساخته‌شده برای برنامه‌نویس‌های ایرانی که مخزن‌های رسمی برایشان کند، فیلتر یا تحریم است.
</p>

<p align="center"><a href="README.md">English</a> · <b>فارسی</b></p>

<p align="center">
  <a href="https://www.npmjs.com/package/mirror-switcher"><img alt="npm version" src="https://img.shields.io/npm/v/mirror-switcher?color=14b8a6&logo=npm&label=npm"></a>
  <a href="https://www.npmjs.com/package/mirror-switcher"><img alt="npm downloads" src="https://img.shields.io/npm/dm/mirror-switcher?color=0ea5e9&label=downloads"></a>
  <a href="https://github.com/hoseininjast/mirror-switcher/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/hoseininjast/mirror-switcher/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/node/v/mirror-switcher?color=339933&logo=nodedotjs&logoColor=white">
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-4f46e5">
  <img alt="no telemetry" src="https://img.shields.io/badge/telemetry-none-4f46e5">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/hoseininjast/mirror-switcher?color=6366f1"></a>
</p>

<p align="center">
  <img alt="npm" src="https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white">
  <img alt="Yarn" src="https://img.shields.io/badge/Yarn-2C8EBB?style=for-the-badge&logo=yarn&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white">
  <img alt="pip" src="https://img.shields.io/badge/pip-3775A9?style=for-the-badge&logo=pypi&logoColor=white">
  <img alt="Composer" src="https://img.shields.io/badge/Composer-885630?style=for-the-badge&logo=composer&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <img alt="Ubuntu" src="https://img.shields.io/badge/Ubuntu-E95420?style=for-the-badge&logo=ubuntu&logoColor=white">
  <img alt="Debian" src="https://img.shields.io/badge/Debian-A81D33?style=for-the-badge&logo=debian&logoColor=white">
</p>

```sh
npx mirror-switcher auto
```

<p align="center">
  <img alt="mirror-switcher testing npm mirrors and switching to the fastest one" src="https://raw.githubusercontent.com/hoseininjast/mirror-switcher/main/docs/demo.svg" width="760">
</p>

<p align="center" dir="rtl"><sub>نتیجه‌ی واقعی از یک اینترنت داخل ایران، دسامبر ۲۰۲۶.</sub></p>

<div dir="rtl">

## ✨ چه کار می‌کند

- **میرورها را از اینترنت شما تست می‌کند.** به هر میرور یک درخواست کوچک می‌فرستد و جدولی
  مرتب‌شده نشان می‌دهد: کد HTTP، تأخیر (latency) و این‌که پاسخ داده یا نه.
- **ابزارها را سوییچ می‌کند.** فایل تنظیمات درست هر ابزار را روی لینوکس، مک و ویندوز ویرایش
  می‌کند (apt فقط روی لینوکس).
- **امتحان‌کردنش بی‌خطر است.** قبل از هر تغییر از فایل بکاپ می‌گیرد، می‌گوید کدام فایل را تغییر
  می‌دهد، خط‌های تغییرکرده را نشان می‌دهد و همه‌ی دستورها `--dry-run` دارند. دستور `reset`
  تنظیمات اصلی را برمی‌گرداند.
- **به خاطر sudo شکست نمی‌خورد.** تنظیمات داکر و apt مال root است. به‌جای خطا دادن، فایل
  جدید را آماده می‌کند و دستور دقیق `sudo` را برای اجرا چاپ می‌کند.
- **بدون تله‌متری.** تنها درخواست‌های شبکه، تست میرورها هستند. هیچ وابستگی (dependency)
  زمان اجرا ندارد.

## 📦 نصب

Node.js نسخه‌ی ۱۸ یا بالاتر لازم است. نصب لازم نیست؛ با `npx` اجرا کنید:

</div>

```sh
npx mirror-switcher status
```

<div dir="rtl">

یا به‌صورت سراسری نصب کنید:

</div>

```sh
npm install -g mirror-switcher
```

<div dir="rtl">

> اگر خود npmjs.org در دسترس نیست، فقط برای همین یک دستور از یک میرور استفاده کنید:

</div>

```sh
npx --registry=https://mirror-npm.runflare.com/ mirror-switcher auto
```

<div dir="rtl">

## 🚀 استفاده

</div>

```text
mirror-switcher status                  ابزارهای نصب‌شده و مخزن فعلی هرکدام
mirror-switcher test [tool]             تست همه‌ی میرورها و چاپ جدول رتبه‌بندی
mirror-switcher use <tool> [mirror]     سوییچ یک ابزار (بدون نام میرور: سریع‌ترین میرور سالم)
mirror-switcher use <tool> default      برگشت به مخزن رسمی
mirror-switcher auto                    اجرای use برای همه‌ی ابزارهای پیداشده
mirror-switcher reset [tool]            برگرداندن تنظیمات به قبل از اولین تغییر
mirror-switcher list [tool]             فهرست میرورهای mirrors.json
```

<div dir="rtl">

ابزارها: `npm`، `yarn`، `pnpm`، `pip`، `composer`، `docker`، `apt`

| گزینه | توضیح |
| --- | --- |
| `-n`، `--dry-run` | فقط نشان می‌دهد چه فایلی و چطور تغییر می‌کند. هیچ چیز (حتی بکاپ) نوشته نمی‌شود. |
| `--timeout <ms>` | مهلت تست هر میرور به میلی‌ثانیه (پیش‌فرض ۵۰۰۰). |
| `--mirrors <file>` | استفاده از فهرست میرور خودتان به‌جای `mirrors.json`. |
| `--json` | خروجی JSON برای `status`، `test` و `list`. |

### 💡 مثال‌ها

</div>

```sh
# الان کدام میرورها کار می‌کنند؟ (سریع‌ترین اول)
mirror-switcher test pip

# سوییچ npm به سریع‌ترین میرور سالم
mirror-switcher use npm

# سوییچ به یک میرور مشخص
mirror-switcher use composer runflare

# ببینید auto چه کار می‌کند، بدون هیچ تغییری
mirror-switcher auto --dry-run

# برگرداندن همه‌ی تغییرات
mirror-switcher reset
```

<div dir="rtl">

### 🔐 داکر و apt (نیاز به root)

فایل‌های `/etc/docker/daemon.json` و `/etc/apt/...` فقط با root قابل تغییرند. اگر بدون
sudo اجرا کنید، mirror-switcher از فایل فعلی بکاپ می‌گیرد، نسخه‌ی جدید را در
`~/.mirror-switcher/staged/` آماده می‌کند و دستور دقیق را چاپ می‌کند، مثلاً:

</div>

```text
sudo cp /home/you/.mirror-switcher/staged/docker__daemon.json /etc/docker/daemon.json
sudo systemctl restart docker
```

<div dir="rtl">

اگر با `sudo` اجرا کنید، فایل مستقیم ویرایش می‌شود. در apt فقط آرشیو اصلی اوبونتو/دبیان
عوض می‌شود. مخزن امنیتی، `ports.ubuntu.com` و مخزن‌های دیگر (داکر، PPA و …) دست نمی‌خورند.

## 🗂 کدام فایل‌ها تغییر می‌کنند

| ابزار | فایل |
| --- | --- |
| npm | `~/.npmrc` |
| yarn 1 / yarn 2+ | `~/.yarnrc` / `~/.yarnrc.yml` |
| pnpm | `~/.config/pnpm/rc` (مک: `~/Library/Preferences/pnpm/rc`، ویندوز: `%LOCALAPPDATA%\pnpm\config\rc`) |
| pip | `~/.config/pip/pip.conf` (ویندوز: `%APPDATA%\pip\pip.ini`) |
| composer | `config.json` در `COMPOSER_HOME` |
| docker | لینوکس: `/etc/docker/daemon.json`، Docker Desktop: `~/.docker/daemon.json` |
| apt | `/etc/apt/sources.list.d/ubuntu.sources` یا `debian.sources` یا `/etc/apt/sources.list` |

جزئیات کامل در [README انگلیسی](README.md#-which-files-are-changed) آمده است.

### 💾 بکاپ و reset

قبل از هر تغییر، فایل فعلی در `~/.mirror-switcher/backups/<tool>/` کپی می‌شود (با متغیر
`MIRROR_SWITCHER_HOME` می‌توانید پوشه را عوض کنید). اولین بکاپ هر ابزار «نسخه‌ی اصلی» حساب
می‌شود و `mirror-switcher reset` همان را برمی‌گرداند. اگر فایل از اول وجود نداشته، reset آن را
پاک می‌کند.

## 🪞 فهرست میرورها

همه‌ی میرورها در [`mirrors.json`](mirrors.json) هستند و هر کسی می‌تواند ویرایشش کند. هر
مورد شامل ابزار، نام کوتاه، آدرس، نگه‌دارنده، لینک منبع و `verified` / `lastVerified` است.

**درباره‌ی `verified`:** یک میرور فقط وقتی `"verified": true` است که کسی آن را تست کرده و در
تاریخ `lastVerified` جواب داده باشد. فهرست فعلی در ۸ دسامبر ۲۰۲۶ از یک اینترنت داخل ایران تست
شد و ۳۹ میرور از ۵۶ میرور جواب دادند. میرورهایی که جواب ندادند حذف نشده‌اند؛ با
`"verified": false` و یک یادداشت درباره‌ی خطا باقی مانده‌اند، چون ممکن است روی یک اینترنت
کار نکنند ولی روی اینترنت دیگری کار کنند. نتیجه‌ی تست از شهرها و اینترنت‌های دیگر خیلی کمک
می‌کند: `node scripts/verify-mirrors.js` را اجرا کنید و Issue یا Pull Request بفرستید.
راهنما: [CONTRIBUTING.md](CONTRIBUTING.md).

میرورها را شرکت‌های دیگر اداره می‌کنند و می‌توانند هر چیزی تحویل بدهند؛ فقط از
سرویس‌دهنده‌هایی استفاده کنید که به آن‌ها اعتماد دارید. npm، yarn و pnpm بسته‌ها را با هش‌های
lockfile بررسی می‌کنند؛ pip فقط با `--require-hashes` این کار را می‌کند.

## 🤝 مشارکت

میرور جدید، میرور خراب یا اصلاحیه؟ [CONTRIBUTING.md](CONTRIBUTING.md) را ببینید یا با قالب
*New mirror* یا *Broken mirror* یک Issue باز کنید.

## 📄 مجوز

[MIT](LICENSE)

</div>
