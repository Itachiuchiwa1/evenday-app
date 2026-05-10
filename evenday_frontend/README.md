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



## 3. Modèles

**`app/Models/Event.php`**
```php
class Event extends Model {
    protected $fillable = ['title','description','date','location','capacity'];
    protected $casts = ['date' => 'datetime'];
    public function registrations() { return $this->hasMany(Registration::class); }
}
```

**`app/Models/Registration.php`**
```php
class Registration extends Model {
    public $timestamps = false;
    protected $fillable = ['event_id','first_name','last_name','email','registered_at'];
    protected $casts = ['registered_at' => 'datetime'];
    public function event() { return $this->belongsTo(Event::class); }
}
```

## 4. API Resources (sérialisation camelCase attendue par le front)

**`app/Http/Resources/EventResource.php`**
```php
public function toArray($request) {
    $count = $this->registrations_count ?? $this->registrations()->count();
    return [
        'id'                 => $this->id,
        'title'              => $this->title,
        'description'        => $this->description,
        'date'               => $this->date->toIso8601String(),
        'location'           => $this->location,
        'capacity'           => $this->capacity,
        'registrationsCount' => $count,
        'remaining'          => max(0, $this->capacity - $count),
        'createdAt'          => $this->created_at?->toIso8601String(),
    ];
}
```

**`app/Http/Resources/RegistrationResource.php`**
```php
public function toArray($request) {
    return [
        'id'            => $this->id,
        'eventId'       => $this->event_id,
        'firstName'     => $this->first_name,
        'lastName'      => $this->last_name,
        'email'         => $this->email,
        'registeredAt'  => $this->registered_at?->toIso8601String(),
    ];
}
```

> Le front renvoie aussi du **camelCase** (`firstName`, `lastName`). Convertis-le
> côté Laravel dans le contrôleur (voir ci-dessous) ou via un middleware
> `ConvertCamelToSnake`.

## 5. Routes — `routes/api.php`

```php
use App\Http\Controllers\EventController;
use App\Http\Controllers\RegistrationController;

Route::get   ('/events',                 [EventController::class, 'index']);
Route::post  ('/events',                 [EventController::class, 'store']);
Route::get   ('/events/{event}',         [EventController::class, 'show']);
Route::put   ('/events/{event}',         [EventController::class, 'update']);
Route::delete('/events/{event}',         [EventController::class, 'destroy']);

Route::post  ('/events/{event}/register',      [RegistrationController::class, 'store']);
Route::get   ('/events/{event}/registrations', [RegistrationController::class, 'index']);
Route::delete('/registrations/{registration}', [RegistrationController::class, 'destroy']);
```

## 6. Contrôleurs (squelette)

**`EventController`**
```php
public function index(Request $r) {
    $q = Event::withCount('registrations');
    if ($s = $r->query('search')) $q->where('title','like',"%$s%");
    if ($d = $r->query('date'))   $q->whereDate('date', $d);
    return EventResource::collection($q->orderBy('date')->get());
}

public function store(Request $r) {
    $data = $r->validate([
        'title'       => 'required|string|max:100',
        'description' => 'nullable|string',
        'date'        => 'required|date',
        'location'    => 'required|string',
        'capacity'    => 'required|integer|min:1',
    ]);
    return new EventResource(Event::create($data));
}

public function show(Event $event) {
    return new EventResource($event->loadCount('registrations'));
}

public function update(Request $r, Event $event) {
    $data = $r->validate([
        'title'       => 'sometimes|string|max:100',
        'description' => 'nullable|string',
        'date'        => 'sometimes|date',
        'location'    => 'sometimes|string',
        'capacity'    => 'sometimes|integer|min:1',
    ]);
    $event->update($data);
    return new EventResource($event->loadCount('registrations'));
}

public function destroy(Event $event) {
    $event->delete();
    return response()->noContent();
}
```

**`RegistrationController`** — règles métier critiques :

```php
public function store(Request $r, Event $event) {
    // accepter camelCase venant du front
    $payload = [
        'first_name' => $r->input('firstName'),
        'last_name'  => $r->input('lastName'),
        'email'      => $r->input('email'),
    ];

    $validator = Validator::make($payload, [
        'first_name' => 'required|string',
        'last_name'  => 'required|string',
        'email'      => 'required|email',
    ]);
    if ($validator->fails()) {
        return response()->json([
            'error'   => 'VALIDATION_ERROR',
            'message' => 'Champs invalides.',
            'errors'  => $validator->errors(),
        ], 400);
    }

    // unicité email
    $exists = $event->registrations()->where('email', $payload['email'])->exists();
    if ($exists) {
        return response()->json([
            'error'   => 'DUPLICATE_EMAIL',
            'message' => "Cette adresse email est deja enregistree pour cet evenement.",
        ], 409);
    }

    // capacité (transaction + lock pour éviter la concurrence)
    return DB::transaction(function () use ($event, $payload) {
        $count = $event->registrations()->lockForUpdate()->count();
        if ($count >= $event->capacity) {
            return response()->json([
                'error'   => 'CAPACITY_REACHED',
                'message' => 'Cet evenement est complet.',
            ], 422);
        }
        $reg = $event->registrations()->create($payload + ['registered_at' => now()]);
        return (new RegistrationResource($reg))->response()->setStatusCode(201);
    });
}

public function index(Event $event) {
    return RegistrationResource::collection($event->registrations()->latest()->get());
}

public function destroy(Registration $registration) {
    $registration->delete();
    return response()->noContent();
}
```

> Idem pour `EventController@store/update` : si tu veux accepter camelCase,
> mappe `firstName/lastName` etc. avant validation, ou ajoute un middleware
> global qui transforme la requête. Pour les évènements le front envoie déjà
> en snake-compatible (`title`, `description`, `date`, `location`, `capacity`).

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

