# মধুপুরের সকল নিউজ

**সত্যের সন্ধানে, মানুষের পাশে**  
ওয়েবসাইট: https://www.madhupurnews.com/

মধুপুর, টাঙ্গাইল ও বাংলাদেশের স্থানীয়, জাতীয় ও আন্তর্জাতিক সংবাদ প্রকাশের বাংলা নিউজ পোর্টাল।

## প্রযুক্তি ও হোস্টিং

- Frontend: HTML, CSS ও JavaScript
- Hosting ও deployment: **Cloudflare Pages**
- Database ও authentication: Supabase
- Server-side routes: Cloudflare Pages Functions
- Repository: `madhupur-news/madhupur-news-portal`

## Cloudflare Pages deployment

1. Cloudflare Dashboard থেকে **Workers & Pages → Pages** খুলুন।
2. `madhupur-news-portal` প্রজেক্টটি GitHub repository-এর সঙ্গে সংযুক্ত রাখুন।
3. Production branch হিসেবে `main` ব্যবহার করুন।
4. Static site হলে Build command ফাঁকা রাখুন এবং Build output directory `/` (repository root) দিন।
5. `main` branch-এ commit হলে Cloudflare Pages স্বয়ংক্রিয়ভাবে deploy করবে।
6. Deploy শেষে `https://www.madhupurnews.com/` এবং `https://madhupurnews.com/` পরীক্ষা করুন।

## Supabase configuration

- `config.js`-এ Supabase project URL এবং **publishable/anon key** ব্যবহৃত হয়।
- কখনো `service_role` বা অন্য secret key browser code, GitHub repository কিংবা public file-এ রাখবেন না।
- Database access অবশ্যই Supabase Row Level Security (RLS) policy দিয়ে নিয়ন্ত্রণ করতে হবে।
- Schema পরিবর্তনের আগে বর্তমান database backup এবং policy যাচাই করুন।

## গুরুত্বপূর্ণ ফাইল

| ফাইল | কাজ |
|---|---|
| `index.html` | হোমপেজ, সংবাদ তালিকা ও মূল UI |
| `article.html` | সংবাদ পড়ার পৃষ্ঠা |
| `admin.html` | প্রশাসনিক প্যানেল |
| `config.js` | Supabase public client configuration |
| `style.css` | সাধারণ স্টাইল |
| `functions/article.js` | সংবাদ পৃষ্ঠার server-side rendering |
| `functions/api/homepage-news.js` | হোমপেজের সংবাদ API ও edge cache |
| `functions/sitemap.xml.js` | XML sitemap |
| `functions/news-sitemap.xml.js` | সাম্প্রতিক সংবাদ sitemap |
| `functions/share/article.js` | সামাজিক মাধ্যমে শেয়ার preview |
| `robots.txt` | crawler নির্দেশনা |

## বিজ্ঞাপন ও পাঠক-সুবিধা

বর্তমানে বিজ্ঞাপন বন্ধ রাখা হয়েছে। মালিকের স্পষ্ট অনুমতি ছাড়া কোনো বিজ্ঞাপন নেটওয়ার্ক পুনরায় চালু করবেন না। OneSignal পাঠক-নোটিফিকেশন সুবিধা বিজ্ঞাপন থেকে আলাদা।

## নিরাপত্তা ও পরিবর্তনের নিয়ম

- Admin authentication, role permissions, Supabase RLS, article publishing, comments, likes, breaking news এবং notification flow অযাচিতভাবে পরিবর্তন করবেন না।
- Reporter-এর draft-only অনুমতি বজায় রাখুন।
- Production পরিবর্তনের আগে সংশ্লিষ্ট ফাইল, database dependency ও Cloudflare Pages Functions route যাচাই করুন।
- নতুন পরিবর্তনের পর হোমপেজ, সংবাদ পৃষ্ঠা, admin login এবং mobile layout পরীক্ষা করুন।
- কোনো deploy বা live test সফল হয়েছে বলে দাবি করবেন না, যতক্ষণ না তা বাস্তবে যাচাই করা হয়েছে।

## প্রকাশনা নীতি

তথ্যের নির্ভুলতা, নির্ভরযোগ্য সূত্র যাচাই, ভারসাম্যপূর্ণ ভাষা ও দায়িত্বশীল সংবাদ প্রকাশকে গুরুত্ব দেওয়া হয়। অভিযোগকে প্রমাণিত সত্য হিসেবে উপস্থাপন করা যাবে না।
