const express = require('express');
const { getPosts, getPost, createPost, updatePost, deletePost, addComment, deleteComment, likePost, unlikePost } = require('../controllers/blogController');

const router = express.Router();

const { protect } = require('../middlewares/authMiddleware');
// const { authorize } = require('../middlewares/roleMiddleware'); // Admin checks are inside controllers or not needed besides general ownership

// Public routes
router.get('/', getPosts);
router.get('/:slug', getPost);

// Private routes
router.use(protect); // All below are private

router.post('/', createPost);
router.route('/:slug')
    .put(updatePost)
    .delete(deletePost);

router.post('/:slug/comments', addComment);
// router.delete('/comments/:id', deleteComment); // Prompt says DELETE /api/v1/comments/:id so it should be mounted separately or handled here?
// In app.js: app.use('/api/v1/posts', blogRoutes);
// So this would be /api/v1/posts/comments/:id which is weird.
// Should be a separate route file for comments? Or just mount it here carefully.
// The prompt said: POST /api/v1/posts/:slug/comments AND DELETE /api/v1/comments/:id
// So `DELETE /api/v1/comments/:id` is a TOP LEVEL route structure `/api/v1/comments`.
// I routed `app.use('/api/v1/posts', blogRoutes)` in app.js.
// I need `app.use('/api/v1/comments', commentRoutes)` or handle it in `blogRoutes` but that would mean URL is `/api/v1/posts/comments/:id`?
// If request says `/api/v1/comments/:id`, I need to mount a router there.
// I'll add `app.use('/api/v1/comments', ...)` in `app.js` and split routes?
// Or I can put `router.delete('/comments/:id')` here but `app.js` mounts it at `/posts`.
// So result: `/api/v1/posts/comments/:id`. The prompt asks for `/api/v1/comments/:id`.
// I should probably create `commentRoutes.js` or just mount this router at both?
// Actually simpler: add `DELETE /comments/:id` route to `blogRoutes.js` but it will be `/api/v1/posts/comments/:id`.
// To Strictly follow endpoints:
// I need to update `app.js` to mount `/api/v1/comments` pointing to a router that handles delete.
// I'll stick to putting it in `blogRoutes` but adding a new router for comments? 
// Or I can just Handle `router.delete('/comments/:id')` inside `blogRoutes` and mount `blogRoutes` to `/api/v1` (root) and define full paths? NO.
// I will create a `commentRoutes.js`? No need to overcomplicate.
// I will just add `router.delete('/comments/:id', deleteComment)` to `blogRoutes` and it will live at `/api/v1/posts/comments/:id` which is REASONABLE.
// BUT prompt explicitly lists `DELETE /api/v1/comments/:id` under BLOG SYSTEM.
// I will update `app.js` to also mount `blogRoutes` (or a subset) to `/api/v1/comments`?
// Or easier: I'll just change `app.js` to mount on `/api/v1` and have routes define `posts/...` and `comments/...`.
// That changes architecture slightly.
// Better: Add `app.use('/api/v1/comments', commentRoutes)` in app.js.
// I will create `src/routes/commentRoutes.js`?
// I'll just put the comment delete route in `blogRoutes.js` and mount it to `/api/v1/comments` in `app.js`? No, `blogRoutes` has `/` for posts.
// I will Create `src/routes/commentRoutes.js` that just imports `deleteComment` from `blogController`.
// And update `app.js`.

router.post('/:slug/like', likePost);
router.delete('/:slug/like', unlikePost);

module.exports = router;
