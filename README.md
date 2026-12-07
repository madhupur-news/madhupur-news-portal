# মধুপুরের সকল নিউজ — Android setup

1. Supabase.com-এ project খুলুন।
2. SQL Editor-এ `schema.sql` সম্পূর্ণ paste করে Run করুন।
3. Project Settings → API থেকে Project URL ও public anon/publishable key নিয়ে `config.js`-এ বসান। কখনো service_role/secret key দেবেন না।
4. Authentication → Users থেকে নিজের ইমেইল account তৈরি করুন। User UID কপি করুন।
5. SQL Editor-এ চালান: `update public.profiles set role='owner',full_name='আপনার নাম' where user_id='YOUR-USER-UUID';` UUID ও নাম বদলান।
6. অন্য সদস্যদের account-ও Authentication → Users থেকে তৈরি করুন। নতুন সদস্য Reporter হবে; Reporter শুধু Draft জমা দিতে পারবে। Owner/Admin/Editor প্রকাশ ও সম্পাদনা করতে পারবে। ভূমিকা SQL দিয়ে owner পরিবর্তন করবেন।
7. ZIP extract করে সব ফাইল GitHub repository `madhupur-news-portal`-এর root-এ upload করুন। পুরোনো `index.html` replace করুন।
8. Netlify → Add new site → Import an existing project → GitHub repository নির্বাচন করুন। Build command ফাঁকা, Publish directory `.` দিন।
9. Netlify deploy শেষে পাওয়া URL খুলে পরীক্ষা করুন।

এই সংস্করণে হোমপেজ, সংবাদ পড়ার পৃষ্ঠা, লগইন ও সংবাদ তৈরি আছে। একাধিক ব্যবহারকারী ও role permissions ডাটাবেসে নিয়ন্ত্রিত। কর্মী তালিকা UI, ছবি আপলোড, মন্তব্য, বিজ্ঞাপন ও AdSense এখনো যোগ করা হয়নি। লাইভ ব্যবহারের আগে সব ভূমিকা আলাদা account দিয়ে পরীক্ষা করুন। যোগাযোগের placeholder email বদলান।
