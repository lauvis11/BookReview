import connection from '../config/db.js'

function formatLocalDate(date = new Date()) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

function addDays(dateStr, delta) {
    const [y, m, d] = String(dateStr).split('-').map(Number)
    if (!y || !m || !d) return formatLocalDate()
    const next = new Date(y, m - 1, d + delta)
    return formatLocalDate(next)
}

function computeStreakFromDailyRows(rows = []) {
    const pagesByDate = new Map()
    let loggedPages = 0
    let loggedMinutes = 0

    for (const row of rows) {
        const dateKey = row?.read_date ? String(row.read_date).slice(0, 10) : null
        const pages = Math.max(0, Number(row?.pages) || 0)
        const minutes = Math.max(0, Number(row?.minutes) || 0)
        if (!dateKey || pages <= 0) continue
        pagesByDate.set(dateKey, (pagesByDate.get(dateKey) || 0) + pages)
        loggedPages += pages
        loggedMinutes += minutes
    }

    const today = formatLocalDate()
    const yesterday = addDays(today, -1)
    const isActiveToday = (pagesByDate.get(today) || 0) > 0

    let currentStreak = 0
    let cursor = isActiveToday ? today : (pagesByDate.get(yesterday) || 0) > 0 ? yesterday : null
    while (cursor && (pagesByDate.get(cursor) || 0) > 0) {
        currentStreak += 1
        cursor = addDays(cursor, -1)
    }

    const sortedDates = Array.from(pagesByDate.keys()).sort()
    let bestStreak = 0
    let run = 0
    let prevDate = null
    for (const dateStr of sortedDates) {
        if (prevDate && addDays(prevDate, 1) === dateStr) {
            run += 1
        } else {
            run = 1
        }
        if (run > bestStreak) bestStreak = run
        prevDate = dateStr
    }

    return {
        current_streak: currentStreak,
        best_streak: bestStreak,
        is_active_today: isActiveToday,
        active_days: pagesByDate.size,
        logged_pages: loggedPages,
        logged_minutes: loggedMinutes,
    }
}

export class ProfileModel{
    static async getProfile({id}){
        const [userProfile] = await connection.query(
            `SELECT BIN_TO_UUID(user_id) id, users.name, users.role, profile_img, bio, users.created_at
             FROM user_profile
             JOIN users ON users.id = user_profile.user_id
             WHERE users.id = UUID_TO_BIN(?);`, [id]
        )
        if(userProfile.length === 0) return false

        const booksByStatusQuery = (status) => connection.query(
            `SELECT BIN_TO_UUID(b.id) id, b.title, b.pages, b.year, b.img,
                    editorial.name editorial,
                    GROUP_CONCAT(DISTINCT genre.name) genre,
                    GROUP_CONCAT(DISTINCT author.name) author,
                    ROUND(COALESCE(AVG(r_all.rate), 0), 1) rate,
                    MAX(rs.pages_read) pages_read,
                    MAX(rs.updated_at) updated_at,
                    MAX(rs.completed_at) completed_at,
                    MAX(r_user.rate) user_rate
             FROM reading_status rs
             JOIN book b ON b.id = rs.book_id
             JOIN editorial ON editorial.id = b.editorial_id
             LEFT JOIN book_genre bg ON bg.book_id = b.id
             LEFT JOIN genre ON genre.id = bg.genre_id
             LEFT JOIN book_author ba ON ba.book_id = b.id
             LEFT JOIN author ON author.id = ba.author_id
             LEFT JOIN ratings r_all ON r_all.book_id = b.id
             LEFT JOIN ratings r_user ON r_user.book_id = b.id AND r_user.user_id = rs.user_id
             WHERE rs.status = ? AND rs.user_id = UUID_TO_BIN(?)
             GROUP BY b.id, b.title, b.pages, b.year, b.img, editorial.name
             ORDER BY MAX(rs.updated_at) DESC`, [status, id]
        )

        const favoritesQuery = () => connection.query(
            `SELECT BIN_TO_UUID(b.id) id, b.title, b.pages, b.year, b.img,
                    editorial.name editorial,
                    GROUP_CONCAT(DISTINCT genre.name) genre,
                    GROUP_CONCAT(DISTINCT author.name) author,
                    ROUND(COALESCE(AVG(r_all.rate), 0), 1) rate,
                    MAX(r_user.rate) user_rate
             FROM users_favorites uf
             JOIN book b ON b.id = uf.book_id
             JOIN editorial ON editorial.id = b.editorial_id
             LEFT JOIN book_genre bg ON bg.book_id = b.id
             LEFT JOIN genre ON genre.id = bg.genre_id
             LEFT JOIN book_author ba ON ba.book_id = b.id
             LEFT JOIN author ON author.id = ba.author_id
             LEFT JOIN ratings r_all ON r_all.book_id = b.id
             LEFT JOIN ratings r_user ON r_user.book_id = b.id AND r_user.user_id = uf.user_id
             WHERE uf.user_id = UUID_TO_BIN(?)
             GROUP BY b.id, b.title, b.pages, b.year, b.img, editorial.name`, [id]
        )

        const ratingsQuery = () => connection.query(
            `SELECT rate FROM ratings WHERE user_id = UUID_TO_BIN(?)`, [id]
        )

        const communityStatsQuery = () => connection.query(
            `SELECT
                COUNT(DISTINCT CASE WHEN c.parent_id IS NULL THEN c.id END) AS reviews_count,
                COUNT(DISTINCT CASE WHEN c.parent_id IS NOT NULL THEN c.id END) AS replies_count,
                COUNT(cl.user_id) AS likes_received
             FROM comments c
             LEFT JOIN comments_likes cl ON cl.comment_id = c.id
             WHERE c.user_id = UUID_TO_BIN(?)`, [id]
        )

        const recentReviewsQuery = () => connection.query(
            `SELECT
                c.id,
                c.content,
                c.create_at,
                BIN_TO_UUID(c.book_id) AS book_id,
                b.title AS book_title,
                b.img AS book_img,
                (
                    SELECT GROUP_CONCAT(DISTINCT a.name ORDER BY a.name SEPARATOR ', ')
                    FROM book_author ba
                    JOIN author a ON a.id = ba.author_id
                    WHERE ba.book_id = b.id
                ) AS book_author,
                (
                    SELECT r.rate
                    FROM ratings r
                    WHERE r.book_id = c.book_id AND r.user_id = c.user_id
                    LIMIT 1
                ) AS user_rate,
                (
                    SELECT COUNT(*)
                    FROM comments_likes cl
                    WHERE cl.comment_id = c.id
                ) AS likes_count
             FROM comments c
             JOIN book b ON b.id = c.book_id
             WHERE c.user_id = UUID_TO_BIN(?) AND c.parent_id IS NULL
             ORDER BY c.create_at DESC, c.id DESC
             LIMIT 6`, [id]
        )

        const readingLogsDailyQuery = () => connection.query(
            `SELECT
                DATE_FORMAT(read_date, '%Y-%m-%d') AS read_date,
                SUM(pages_delta) AS pages,
                SUM(minutes_spent) AS minutes
             FROM reading_logs
             WHERE user_id = UUID_TO_BIN(?)
             GROUP BY read_date
             ORDER BY read_date DESC`, [id]
        ).catch(() => [[]])

        const [
            [reading],
            [completed],
            [wantToRead],
            [favorites],
            [ratingRows],
            [communityRows],
            [recentReviews],
            [dailyLogRows],
        ] = await Promise.all([
            booksByStatusQuery('reading'),
            booksByStatusQuery('completed'),
            booksByStatusQuery('want_to_read'),
            favoritesQuery(),
            ratingsQuery(),
            communityStatsQuery(),
            recentReviewsQuery(),
            readingLogsDailyQuery(),
        ])

        const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        let ratingSum = 0
        for (const row of ratingRows) {
            const val = Number(row.rate)
            if (!Number.isFinite(val) || val <= 0) continue
            ratingSum += val
            const bucket = Math.min(5, Math.max(1, Math.round(val)))
            ratingDistribution[bucket] += 1
        }
        const ratingsCount = ratingRows.length
        const averageRating = ratingsCount > 0 ? Number((ratingSum / ratingsCount).toFixed(1)) : 0

        const readingHabit = computeStreakFromDailyRows(dailyLogRows)
        const completedPages = completed.reduce((acc, b) => acc + Math.max(0, Number(b.pages) || 0), 0)
        const readingPages = reading.reduce((acc, b) => acc + Math.max(0, Number(b.pages_read) || 0), 0)
        const totalPagesRead = Math.max(readingHabit.logged_pages, completedPages + readingPages)

        const community = communityRows?.[0] || {}

        return {
            ...userProfile[0],
            reading,
            completed,
            want_to_read: wantToRead,
            favorites,
            recent_reviews: recentReviews,
            stats: {
                reading_count: reading.length,
                completed_count: completed.length,
                want_to_read_count: wantToRead.length,
                favorites_count: favorites.length,
                ratings_count: ratingsCount,
                average_rating: averageRating,
                rating_distribution: ratingDistribution,
                reviews_count: Number(community.reviews_count) || 0,
                replies_count: Number(community.replies_count) || 0,
                likes_received: Number(community.likes_received) || 0,
                total_pages_read: totalPagesRead,
                ...readingHabit,
            },
        }
    }

    static async update({id, input}){
        const { name, ...profileFields } = input

        if (typeof name === 'string') {
            const trimmedName = name.trim()
            const [existing] = await connection.query(
                `SELECT BIN_TO_UUID(id) id FROM users
                 WHERE name = ? AND id != UUID_TO_BIN(?)
                 LIMIT 1;`,
                [trimmedName, id]
            )
            if (existing.length > 0) {
                return { conflict: 'name' }
            }

            await connection.query(
                `UPDATE users SET name = ?
                 WHERE id = UUID_TO_BIN(?);`,
                [trimmedName, id]
            )
        }

        // Whitelist de columnas permitidas para prevenir SQL injection
        const ALLOWED_COLUMNS = ['profile_img', 'bio']
        const safeEntries = Object.entries(profileFields).filter(([key]) => ALLOWED_COLUMNS.includes(key))

        if (safeEntries.length > 0) {
            const setClauses = safeEntries.map(([key]) => `\`${key}\` = ?`)
            const values = safeEntries.map(([, value]) => value)
            values.push(id)

            await connection.query(
                `UPDATE user_profile SET ${setClauses.join(', ')}
                WHERE user_id = UUID_TO_BIN(?);
                `, values
            )
        }

        if (typeof name !== 'string' && safeEntries.length === 0) return false

        const [dataUpdate] = await connection.query(
            `SELECT BIN_TO_UUID(up.user_id) id, u.name, up.profile_img, up.bio
             FROM user_profile up
             JOIN users u ON u.id = up.user_id
             WHERE up.user_id = UUID_TO_BIN(?);
            `, [id]
        )

        return dataUpdate[0]
    }
}
