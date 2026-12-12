# PROJECT CONTEXT (read this first, update at the end of every phase)

## What this is
"Simmer": a recipe-sharing web app. Browse a feed, search with filters, save recipes, create/edit your own recipes, like/comment/rate, public profiles with follow, and a weekly meal planner that generates a shopping list.
This is a university project. Do ONLY what the current phase prompt lists. Nothing extra.

## Fixed decisions (do not change without asking)
- Angular 22 with NgModules (standalone=false). Feature modules are lazy-loaded.
- Use `ng generate` and keep the file naming the CLI produces in this project (e.g. `app-module.ts`, `core-module.ts`).
- UI: Angular Material for components. Tailwind CSS only as a shortcut for layout/spacing/utility styling. Avoid hand-written CSS unless necessary.
- Backend: Firebase through AngularFire (Authentication + Firestore only). NO Firebase Storage.
- Images: Cloudinary unsigned upload from the browser (cloudName and uploadPreset live in the environment files). Never add an API key or secret to the project.
- Dependencies: @angular/fire 22.0.0-rc.1 with firebase 13.x and TypeScript 6.0. No `--legacy-peer-deps` is needed. If `npm install` complains, report it, do not force it.
- No extra libraries. No interceptors, loaders or custom directives unless a phase asks for them. Dialogs (Angular Material) are used only where the design shows them (see Design).
- Typed code (no `any`), RxJS without nested subscribes, Reactive Forms for every form.
- The app is zoneless. Any state changed in async code (subscribe, promises, Firebase callbacks) must be a signal (or use toSignal / async pipe). Do not use plain fields for it.

## Design (from the Figma prototype)
- Style: clean and warm. Pill-shaped buttons, large rounded cards, outlined Material form fields, Roboto font.
- Colors (define once as CSS variables and Tailwind theme tokens; set the Material primary to the orange):
  - Primary orange `#F4511E` (main buttons, active accents)
  - Page background cream `#FFFBF6`
  - Hero / profile / big card background beige `#F6E8D7`
  - Active nav pill and soft highlight `#FFE9DD`
  - Headings dark brown `#2B211B`, body text `#645144`
  - Eyebrow / link text brown-red `#9C3A17`
  - Cuisine chip background `#E5F0E1`, chip text `#2E6531`
  - Footer background `#F4EDE3`, card border `#F0ECE6`
- Navbar (logged in): logo icon + "simmer." | Recipes, Search, Saved, Meal Planner | "+ Add Recipe" button | avatar with dropdown (My profile, Logout).
- Navbar (logged out): only the logo + "simmer." on the left and Login / Register on the right (text buttons; the button of the current page gets the peach pill). No main links, no "+ Add Recipe", no avatar.
- Footer: logo on the left, "© {year} Simmer. Made for home cooks." on the right.
- Screens in the prototype (all screens now exist): Login, Register, Recipe feed (hero + 3 cards per page with numbered pagination), Recipe details, Search (search bar + filter panel + results), Saved recipes, Add recipe, My profile, Other user's profile (Follow button), Meal planner (+ pick-a-recipe dialog), Shopping list.
- Auth pages (Login and Register): a centered split card. Left side: a food photo with a cream caption card on it ("THE SIMMER COMMUNITY" / "Good food brings us together."). Right side: small brown eyebrow (WELCOME BACK / CREATE AN ACCOUNT), big title (Log in / Join Simmer), one-line subtitle, outlined fields, full-width orange pill button, and a link to the other page ("New to Simmer? Create an account" / "Already have an account? Log in").
  - Login fields: Email (hint you@example.com), Password. Required fields only; do not enforce a minimum length on login.
  - Register fields: Name, Email, Password (hint "At least 8 characters", minimum 8), Confirm password (must match). Register has NO bio field.
  - Images: public/login.jpg and public/register.jpg (referenced as /login.jpg and /register.jpg). Logo icon: public/Brandmark.png (referenced as /Brandmark.png in the navbar). These files are added by me; do not generate or download images.
- Recipe details page (/recipes/:id): "← Back to recipes" link. Top: big photo on the left; on the right the cuisine chip, cooking time, average rating, title, description, author avatar + name + Follow button, then three actions: Like (heart with count), Save (bookmark), "+ Add to Meal Plan" (orange). Below: Ingredients card (amount + unit in green, then the name), Cooking steps card (numbered circles), Nutritional facts card (calories, protein, carbs, fat, per serving, on the light green background), Ratings & reviews card (average + count, reviews list with author, stars and text; "Rate this recipe" with 5 stars, a review text field, Post review button), Comments card (author, relative time such as "2 days ago", text; the current user's own comments show Edit and Delete; an add-comment field and a Post comment button).

- Edit recipe (/recipes/manage/:id/edit): the same form as Add recipe, filled with the recipe's data, titled "Edit recipe", back link "← My profile", a "Replace photo" button, Cancel and "Save changes" buttons, and a red text button "Delete recipe" at the bottom left. Ingredient rows have a remove (x) button. Step rows have a move-up (arrow) button and a remove (x) button. There are "+ Add ingredient" and "+ Add step" buttons.
- Own profile: each recipe card also shows Edit and Delete buttons. After saving an edit show the green message "Recipe changes saved". After a delete show the green message "<title> was deleted". When no recipes are left show an empty state: "No recipes yet" / "Add a dish to start your community cookbook." / "+ Add Recipe" link.
- Account menu (avatar dropdown, use mat-menu): the user's name at the top, then "My Profile" and "Logout".
- Dialogs (Angular Material dialogs; build one small reusable confirm dialog in shared):
  - Delete recipe: "Delete recipe?" / "<title> will be removed from your profile. This can't be undone." / Cancel, Delete recipe.
  - Delete comment: "Delete comment?" / "This comment will be removed from the discussion." / Cancel, Delete comment.
  - Edit your comment: a text field, Cancel, Save comment.
  - Choose a cuisine: a list of Italian, Mediterranean, Mexican, American, plus Cancel. Used by the Search filter and by the Add/Edit recipe form.
  - Pick a recipe and Add to meal plan: see Meal planner below.
- Green messages (Material snackbar styled green with a check mark): "Review posted", "Recipe changes saved", "<title> was deleted".
- Meal planner details: the rows are Breakfast, Lunch, Dinner and Snacks. "Pick a recipe" dialog: title, subtitle "<Day> · <Meal>", a search field, two chips "Saved recipes" and "Recipe feed" to choose the source, and a list of recipes each with a "+ Select" button. "Add to meal plan" dialog (opened from Recipe details): title, subtitle "<week range> · Select an available slot", and a grid with one row per meal (Breakfast, Lunch, Dinner, Snacks) and 7 round day buttons (Mon to Sun); slots already taken are disabled.
- Interactive states: Like = heart outline or filled with the count; Save toggles "Save" / "Saved" (green when saved); Follow toggles "Follow" / "Following ✓"; rating = 5 stars filled up to the chosen one; each shopping list item has a checkbox.

## Routes (final)
- /auth/login, /auth/register
- /recipes (feed), /recipes/:id (details)
- /recipes/manage/new, /recipes/manage/:id/edit (guarded). The `recipes/manage` lazy route must be declared BEFORE `recipes` in the main routes.
- /search, /saved (guarded)
- /profile/:id (guarded). "My profile" is /profile/<current uid>.
- /meal-planner, /meal-planner/shopping-list (guarded)

## Data model decisions
- User (Firestore `users/{uid}`): uid, email, displayName, bio (optional), photoURL (optional), createdAt. Bio is not collected at registration (the Figma Register screen has no bio field); show it on a profile only if it exists. Avatar falls back to the first letter of the name. There is no edit-profile screen.
- Recipe: title, description, cuisine, cookingTime (minutes), imageUrl (Cloudinary secure_url), ingredients[], steps[], nutrition (calories, protein, carbs, fat; optional), authorId, authorName, authorPhotoURL, likesCount, ratingAvg, ratingCount, createdAt. Author and counters are stored on the recipe document because Firestore has no joins.
- Ingredient: name, amount (number), unit (select: g, kg, ml, l, cup, tbsp, tsp, or none for countable items like 2 avocados), category (select: Produce, Meat & seafood, Pantry, Dairy). Cuisines are exactly: Italian, Mediterranean, Mexican, American. The shopping list sums by name (lowercase) + unit; different units for the same ingredient stay as separate lines.
- Pagination, search and filters are client-side: load recipes, then paginate (3 per page) and filter (name, cuisine, ingredients, max cooking time) in the app.
- Meal planner: 4 meals (Breakfast, Lunch, Dinner, Snacks) x 7 days (Monday to Sunday) for the current week only. No week navigation.
- No Cloud Functions. Counters (likes, ratings, followers) are updated from the client.
- Recipe details decisions: do not show a "Serves ..." line (the Add Recipe form has no servings field). Show ingredient amounts as plain numbers (0.25 cup), not fractions. "+ Add to Meal Plan" opens the "Add to meal plan" dialog described in Design. One review per user per recipe (posting again updates it). Comments can be edited and deleted only by their author. Use a small pipe for relative time ("2 days ago"). The Follow button appears on the details page and on the other-user profile.

## Course requirements (must all be satisfied by the end)
1. UI prototype in Figma (done).
2. Reactive Forms with validation.
3. Firebase (instead of manual HTTP requests). Cloudinary upload is the only HTTP call.
4. At least 5 pages besides auth.
5. Well-organized, structured components.
6. Data binding, directives and pipes.
7. Centralized services with Dependency Injection.
8. Running successfully on a server (Firebase Hosting) with all functionality working, so Firestore rules must be correct before deploying.
9. Component library (Angular Material).

## Structure
src/app/core, src/app/shared, src/app/features/<feature>
Modules: Core, Shared, Auth, RecipeDiscovery, RecipeManage, Interactions, SearchSaved, Profile, MealPlanner.
Shared will hold: RecipeCard, StarRating, ConfirmDialog, and the pipes (time format, recipe filter, relative time).
(The old MyRecipes screen is replaced by the Recipes tab inside Profile.)

## Agent rules
- Keep command output short. Do not print full logs.
- Do not re-read files you already wrote in this session.
- Do only what the current phase lists. If something seems missing, tell me instead of adding it.
- At the end of each phase: update the "Phase status" and "Notes from finished phases" sections of this file.

## Phase status
- Phase 0: DONE
- Phase 1: DONE
- Phase 2 (Shared pieces + RecipeManage + Feed): DONE
- Phase 3 (Recipe details + likes + reviews + comments): DONE
- Phase 4 (Saved + Search): DONE
- Phase 5 (Profile + Follow): DONE
- Phase 6 (Meal planner + Add to meal plan dialog + Shopping list): DONE
- Phase 7 (Polish, Firestore rules, deploy): IN PROGRESS (polish, Firestore rules, and Hosting config done; deploy pending `firebase-tools`)

## Notes from finished phases
- Phase 0: Angular 22.3, Material 22.3.2, Tailwind 4, AngularFire 22.0.0-rc.1, Firebase 13.4.0. Environment files contain `firebase` and `cloudinary` keys (no secrets). Cloudinary unsigned upload was tested and works. Initial bundle warning (about 777 kB) is expected and goes away with lazy loading.
- Phase 1: Configured Material 3 orange theme (`#F4511E` primary, `#FFFBF6` surface, `#2B211B` / `#645144` text, pill buttons) in `src/material-theme.scss` and CSS variables + Tailwind `@theme inline` tokens in `src/styles.css`. Added `User` model (`src/app/core/models/user.ts`), `AuthService` (`src/app/core/services/auth.ts`), `authGuard` (`src/app/core/guards/auth-guard.ts`), `Navbar` (`src/app/core/components/navbar/`), `Footer` (`src/app/core/components/footer/`), and `CoreModule` (`src/app/core/core-module.ts`, single-import guarded and imported in `AppModule`). Added lazy-loaded `AuthModule` (`src/app/features/auth/`) with `Login` (`/auth/login`) and `Register` (`/auth/register`) split-card pages using signals (`isSubmitting`, `errorMessage`) for zoneless async UI updates. **Temporary:** in `src/app/app-routing-module.ts`, `''` and `**` redirect to `'auth/login'` until `/recipes` is created in Phase 4. Initial bundle budget in `angular.json` was raised to `1.2MB` warning / `1.5MB` error because `CoreModule` + Firebase Auth/Firestore + Material total ~1.08 MB raw (~272 kB transfer).
- Phase 2: Added `Recipe`, `Ingredient`, `Nutrition`, `RecipeInput`, `CUISINES`, `UNITS`, and `CATEGORIES` (`src/app/core/models/recipe.ts`), `NotificationService` (`src/app/core/services/notification.ts`) with `SuccessSnackbar` (`src/app/core/components/success-snackbar/`) and `.simmer-snackbar-success` styling in `src/styles.css`, `RecipeService` (`src/app/core/services/recipe.ts`), and `CloudinaryService` (`src/app/core/services/cloudinary.ts`). Created `SharedModule` (`src/app/shared/shared-module.ts`) declaring/exporting `UserAvatar`, `RecipeCard`, `TimeFormatPipe`, `ConfirmDialog`, and `CuisineDialog`, plus re-exporting `CommonModule`, `ReactiveFormsModule`, `RouterModule`, and Material modules. Added lazy-loaded `RecipeManageModule` (`src/app/features/recipe-manage/`) guarded by `authGuard` with `RecipeForm` serving `/recipes/manage/new` and `/recipes/manage/:id/edit` using signals for zoneless async state (`selectedCuisine`, `photoPreviewUrl`, `isSaving`, `isDeleting`, `loadedRecipe`). Added lazy-loaded `RecipeDiscoveryModule` (`src/app/features/recipe-discovery/`) with `RecipeFeed` at `/recipes` (hero card using `/login.jpg` from `public/`, section header, 3-per-page client-side pagination, loading/empty/error states). Updated `src/app/app-routing-module.ts` order (`auth`, guarded `recipes/manage`, `recipes`, with `''` and `**` redirecting to `recipes`) and mobile `"Recipes"` nav exact matching in `src/app/core/components/navbar/navbar.html`. **Temporary:** in `RecipeForm` (`src/app/features/recipe-manage/recipe-form/recipe-form.ts` and `.html`), the edit page back link points to `/recipes` ("← Recipes") and save/delete redirects go to `/recipes`; these will point to the user's profile in the Profile phase. Also, links to `/recipes/:id`, `/search`, and `/meal-planner` point to routes to be added in later phases.
- Phase 3: Fixed `Navbar` inactive (`#665E55`) and active (`#963412` on peach pill) colors, updated `"Recipes"` active route logic to match `/recipes` and `/recipes/:id` (excluding `/recipes/manage/*`) on desktop and mobile, split the feed hero heading onto two lines, and restricted `RecipeService.update` to editable fields only while adding `RecipeService.watchById`. Added `Review` (`src/app/core/models/review.ts`), `Comment` (`src/app/core/models/comment.ts`), and `InteractionService` (`src/app/core/services/interaction.ts`) using Firestore subcollections `recipes/{id}/likes/{uid}`, `recipes/{id}/reviews/{uid}` (transactional rating average/count updates), and `recipes/{id}/comments/{commentId}`. Added `StarRating` (`src/app/shared/components/star-rating/`), `TimeAgoPipe` (`src/app/shared/pipes/time-ago-pipe.ts`), and `EditCommentDialog` (`src/app/shared/components/edit-comment-dialog/`) to `SharedModule`. Created `InteractionsModule` (`src/app/features/interactions/`) declaring/exporting `LikeButton`, `ReviewsList`, `RatingForm`, and `CommentsSection`. Added `RecipeDetails` (`src/app/features/recipe-discovery/recipe-details/`) with `IngredientsList`, `StepsList`, and `NutritionFacts` at public route `/recipes/:id` in `RecipeDiscoveryRoutingModule`.
- Phase 4: Added `isSaved(recipeId)`, `toggleSave(recipeId)`, and `watchSavedIds()` to `InteractionService` (`src/app/core/services/interaction.ts`) using Firestore subcollection `users/{uid}/saved/{recipeId}` storing `{ recipeId, savedAt }`. Added `RecipeFilterPipe` (`src/app/shared/pipes/recipe-filter-pipe.ts`) to `SharedModule` (declared and exported) filtering by recipe name, cuisine, ingredient names, and max cooking time. Added `SaveButton` (`src/app/features/interactions/save-button/`) to `InteractionsModule` and placed it next to `LikeButton` in `RecipeDetails`. Created lazy-loaded `SearchSavedModule` (`src/app/features/search-saved/`) with `Search` (`/search`, Reactive Forms + `CuisineDialog` + `RecipeFilterPipe` + loading/empty/error states) and `Saved` (`/saved`, live `combineLatest` stream + loading/empty/error states), both guarded by `authGuard` in `src/app/app-routing-module.ts` while keeping `recipes/manage` before `recipes`. Note: `node_modules` was missing in the repo and installed with `npm ci`; running `npm ci` and `ng build` (font inlining) in this environment required `NODE_OPTIONS=--use-system-ca` due to the local root CA.
- Phase 6: Added `MealPlanEntry`, `MealDay`, `MealType`, `MEAL_DAYS`, and `MEAL_TYPES` (`src/app/core/models/meal-plan.ts`) and `MealPlanService` (`src/app/core/services/meal-plan.ts`) using Firestore subcollection `users/{uid}/mealPlan/{day}_{meal}` storing `{ day, meal, recipeId, weekStart, addedAt }`. Added `AddToPlanDialog` (`src/app/shared/components/add-to-plan-dialog/`) and `MatCheckboxModule` to `SharedModule`, and wired the `"+ Add to Meal Plan"` button on `RecipeDetails` (`src/app/features/recipe-discovery/recipe-details/`). Created lazy-loaded `MealPlannerModule` (`src/app/features/meal-planner/`) guarded by `authGuard` at `/meal-planner` (`MealPlanner` + `PickRecipeDialog`) and `/meal-planner/shopping-list` (`ShoppingList`), wired in `src/app/app-routing-module.ts`.
- Phase 5: Created lazy-loaded `ProfileModule` at guarded route `/profile/:id`, `ProfileService` for user data and Firestore follower subcollections (`users/{uid}/followers/{followerUid}`), and a reusable `FollowButton` used on profiles and recipe details. Profiles show their bio when present, recipe/follower counts, and their published recipes; owners can add, edit, and delete recipes, with the specified empty state and success messages. Added author-filtered recipe loading (`RecipeService.getByAuthor`) and updated recipe form navigation (`← My profile`, Cancel, save/delete redirects) to return to the owner's profile. Fixed `AuthService.currentUser$` and `ProfileService.watchUser` to include `{ idField: 'uid' }`, switched `ProfileService.toggleFollow` to `firebaseUser$` with `getDoc` + `setDoc`/`deleteDoc`, guarded `Profile` against missing `createdAt` or missing user docs on own profile, and updated `FollowButton` to use `input.required`, redirect unauthenticated clicks to `/auth/login`, and report `permission-denied` errors.
- Phase 7: Added `firestore.rules`, `firebase.json` (Hosting `public: "dist/recipe-app/browser"` with SPA rewrite to `/index.html`, plus Firestore rules reference), and `.firebaserc` (`simmer-fb83e`). Fixed nested `<main>` landmark and full-width wrapper in `src/app/features/profile/profile/profile.html` and fixed outdated service imports in `cloudinary.spec.ts`, `meal-plan.spec.ts`, `notification.spec.ts`, and `recipe.spec.ts` so `tsconfig.app.json` and `tsconfig.spec.json` both type-check cleanly and `ng build` succeeds. Remaining step: install/authenticate `firebase-tools` locally and run `firebase deploy`.
