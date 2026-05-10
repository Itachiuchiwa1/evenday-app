# EvenTix — Frontend React (test technique)

Interface React (TanStack Start + Tailwind v4) pour l'application de gestion
d'évènements. Le backend doit être implémenté **séparément en Laravel**
(spécification ci-dessous).

## Lancer le frontend

```bash
npm install
cp .env.example .env   # ajuster VITE_API_URL si besoin
npm run dev
```

Variable d'environnement :
- `VITE_API_URL` (défaut `http://localhost:8000/api`)

---

# Backend Laravel — Spécification à implémenter

Le frontend appelle les endpoints ci-dessous. Tous renvoient du JSON et
acceptent CORS depuis `http://localhost:3000` (et autres origines de dev).

## 1. Setup Laravel

```bash
composer create-project laravel/laravel eventix-api
cd eventix-api
php artisan install:api          # active le routing /routes/api.php
```

Configurer la base (SQLite recommandé pour simplicité) dans `.env` :

```
DB_CONNECTION=sqlite
```

```bash
touch database/database.sqlite
```

### CORS
Dans `config/cors.php`, autoriser le frontend :

```php
'paths' => ['api/*'],
'allowed_methods' => ['*'],
'allowed_origins' => ['http://localhost:3000', 'http://localhost:5173'],
'allowed_headers' => ['*'],
```

## 2. Migrations

`database/migrations/xxxx_create_events_table.php`

```php
Schema::create('events', function (Blueprint $table) {
    $table->id();
    $table->string('title', 100);
    $table->text('description')->nullable();
    $table->dateTime('date');
    $table->string('location');
    $table->unsignedInteger('capacity');
    $table->timestamps();
});
```

`database/migrations/xxxx_create_registrations_table.php`

```php
Schema::create('registrations', function (Blueprint $table) {
    $table->id();
    $table->foreignId('event_id')->constrained()->cascadeOnDelete();
    $table->string('first_name');
    $table->string('last_name');
    $table->string('email');
    $table->timestamp('registered_at')->useCurrent();
    $table->unique(['event_id', 'email']);  // unicité email par évènement
});
```

```bash
php artisan migrate
```


## 7. Codes HTTP attendus (résumé pour la grille)

| Cas                              | Code | Body            |
|----------------------------------|------|-----------------|
| Validation échouée               | 400  | `{error, message, errors}` |
| Évènement introuvable            | 404  | défaut Laravel  |
| Email déjà inscrit               | 409  | `{error:'DUPLICATE_EMAIL', message}` |
| Capacité atteinte                | 422  | `{error:'CAPACITY_REACHED', message}` |
| Création OK                      | 201  | resource        |

Pour transformer le 404 par défaut en JSON, dans `bootstrap/app.php` :
```php
->withExceptions(function (Exceptions $e) {
    $e->render(function (ModelNotFoundException $ex, $request) {
        if ($request->is('api/*')) {
            return response()->json(['error' => 'NOT_FOUND', 'message' => 'Ressource introuvable.'], 404);
        }
    });
});
```

## 8. Lancer le backend

```bash
php artisan serve   # http://localhost:8000
```

Le frontend pointera automatiquement sur `http://localhost:8000/api`.

## 9. Test rapide (curl)

```bash
curl -X POST http://localhost:8000/api/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Conférence Laravel","date":"2025-12-01T18:00:00Z","location":"Ouaga","capacity":2}'

curl -X POST http://localhost:8000/api/events/1/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Aminata","lastName":"Ouedraogo","email":"a@x.com"}'
```

