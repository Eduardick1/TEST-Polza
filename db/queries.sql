\set ON_ERROR_STOP on

-- 1. Топ-5 категорий по числу компаний
SELECT
  category,
  count(*) AS companies
FROM companies
GROUP BY category
ORDER BY companies DESC, category
LIMIT 5;

-- 2. Средний рейтинг по городам среди компаний с 10+ отзывами
SELECT
  city,
  round(avg(rating), 2) AS avg_rating,
  count(*) AS companies
FROM companies
WHERE reviews_count >= 10
  AND rating IS NOT NULL
GROUP BY city
ORDER BY avg_rating DESC;

-- 3. Доля компаний с сайтом по категориям
SELECT
  category,
  round(
    100.0 * count(*) FILTER (WHERE site IS NOT NULL AND site <> '') / count(*),
    1
  ) AS pct_with_site
FROM companies
GROUP BY category
ORDER BY pct_with_site DESC;
