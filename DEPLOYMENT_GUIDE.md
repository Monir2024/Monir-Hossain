# সত্যবার্তা২৪ (SHOTTOBARTA24) — Official Deployment & Operations Guide

> **স্লোগান:** সত্যের পথে, মানুষের সাথে  
> **কাস্টম ডোমেইন:** চূড়ান্ত হলে Netlify Custom Domains থেকে সংযুক্ত করুন  
> **হোস্টিং প্ল্যাটফর্ম:** Netlify  
> **ডেটাবেজ ও স্টোরেজ:** Firebase Firestore / LocalStorage Hybrid Engine  
> **বিজ্ঞাপন নেটওয়ার্ক:** Adsterra Official Placement Integration  

---

## ১. GitHub & Netlify Deployment Step-by-Step

### ধাপ ১: GitHub Repository তৈরি
1. আপনার GitHub অ্যাকাউন্টে যান এবং নতুন repository তৈরি করুন: `shottobarta24-news-portal`।
2. কোড পুশ করুন:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Shottobarta24 professional news portal"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/shottobarta24-news-portal.git
   git push -u origin main
   ```

### ধাপ ২: Netlify-তে ডিপ্লয়
1. [app.netlify.com](https://app.netlify.com)-এ লগইন করুন।
2. **"Add new site"** -> **"Import an existing project"** -> **"GitHub"** নির্বাচন করুন।
3. `shottobarta24-news-portal` রিপোজিটরিটি বেছে নিন।
4. বিল্ড সেটিংস স্বয়ংক্রিয়ভাবে `netlify.toml` থেকে নেওয়া হবে:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Node version:** `20`
5. **Deploy site** বাটনে ক্লিক করুন। ২ মিনিটের মধ্যে আপনার সত্যবার্তা২৪ লাইভ হয়ে যাবে!

---

## ২. Supabase PostgreSQL ডেটাবেজ সেটআপ (ঐচ্ছিক)

1. [supabase.com](https://supabase.com)-এ নতুন প্রজেক্ট তৈরি করুন (নাম: `shottobarta24-db`)।
2. বামপাশের মেনু থেকে **SQL Editor**-এ যান।
3. এই প্রজেক্টের `src/services/schema.sql` ফাইলের পুরো কোডটি কপি করে রান করুন।
4. আপনার টেবিলগুলো (`news_articles`, `categories`, `breaking_news`, `advertisements`, ইত্যাদি) তৈরি হয়ে যাবে।
5. **Project Settings -> API** থেকে `Project URL` এবং `anon/public key` সংগ্রহ করে এনভায়রনমেন্ট ভেরিয়েবলে বসান।

---

## ৩. Adsterra বিজ্ঞাপন সেটআপ ও নিয়ন্ত্রণ

ওয়েবসাইটে Adsterra-এর বিজ্ঞাপন নিয়ন্ত্রণ করার সম্পূর্ণ ব্যবস্থা অ্যাডমিন প্যানেলে সংযুক্ত করা হয়েছে:
1. অ্যাডমিন ড্যাশবোর্ডে লগইন করুন (`/admin`)।
2. বামপাশের মেনু থেকে **"Advertisement"** অপশনে ক্লিক করুন।
3. **Popunder Ads**, **Social Bar Ads** এবং **11টি ব্যানার স্লট** (Header, In-Article, Sidebar, Footer, Mobile Sticky) প্রতিটি আলাদাভাবে অন/অফ করতে পারবেন।
4. Adsterra ড্যাশবোর্ড থেকে প্রাপ্ত ব্যানার স্ক্রিপ্ট বা কোড বসিয়ে **"Save Settings"** চাপুন।
5. **নিরাপত্তা নীতি:** সাধারণ লেখক বা সাংবাদিক বিজ্ঞাপন কোড পরিবর্তন করতে পারবে না; শুধুমাত্র **Super Admin** এটি সম্পাদন করতে পারবেন।

---

## ৪. প্রথমবার Super Admin এক্সেস

- **সুপার অ্যাডমিন ইমেইল:** `monir.lakshmipur34@gmail.com`
- **ইউজার রোল:** Super Admin
- অ্যাডমিন প্যানেল সরাসরি এক্সেস: `/admin`
- অ্যাডমিন ড্যাশবোর্ডের উপরে যেকোনো সময় ইউজার রোল পরিবর্তন বা প্রোফাইল পর্যবেক্ষণ করা যায়।

---

## ৫. এসইও (SEO) এবং ফেসবুক শেয়ারিং

- **Facebook Social Share:** ওপেন গ্রাফ মেটা ট্যাগ (`og:title`, `og:image`, `og:description`, `og:url`) স্বয়ংক্রিয়ভাবে সংযুক্ত। ফেসবুক স্ক্র্যাপার যাতে ১২০০x৬৩০ পিক্সেলের প্রফেশনাল ইমেজ ও বাংলা শিরোনাম প্রিভিউতে পায় তার নিশ্চয়তা রাখা হয়েছে।
- **Google News & Schema.org:** প্রতিটি নিউজের নিচে `NewsArticle` স্ট্রাকচার্ড ডেটা এবং সাইটব্যাপী `NewsMediaOrganization` স্কিমা কার্যকর করা রয়েছে।
