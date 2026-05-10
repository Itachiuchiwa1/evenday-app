<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Registration;
use App\Http\Resources\RegistrationResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class RegistrationController extends Controller
{
    public function store(Request $request, Event $event)
    {
        // Convertir camelCase en snake_case
        $payload = [
            'first_name' => $request->input('firstName'),
            'last_name'  => $request->input('lastName'),
            'email'      => $request->input('email'),
        ];

        $validator = Validator::make($payload, [
            'first_name' => 'required|string|max:255',
            'last_name'  => 'required|string|max:255',
            'email'      => 'required|email|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error'   => 'VALIDATION_ERROR',
                'message' => 'Champs invalides.',
                'errors'  => $validator->errors(),
            ], 400);
        }

        // Vérifier l'unicité de l'email
        $exists = $event->registrations()->where('email', $payload['email'])->exists();
        if ($exists) {
            return response()->json([
                'error'   => 'DUPLICATE_EMAIL',
                'message' => 'Cette adresse email est déjà enregistrée pour cet événement.',
            ], 409);
        }

        // Transaction avec lock pour éviter la concurrence
        return DB::transaction(function () use ($event, $payload) {
            $count = $event->registrations()->lockForUpdate()->count();
            
            if ($count >= $event->capacity) {
                return response()->json([
                    'error'   => 'CAPACITY_REACHED',
                    'message' => 'Cet événement est complet.',
                ], 422);
            }

            $registration = $event->registrations()->create([
                ...$payload,
                'registered_at' => now(),
            ]);

            return (new RegistrationResource($registration))
                ->response()
                ->setStatusCode(201);
        });
    }

    public function index(Event $event)
    {
        $registrations = $event->registrations()->latest('registered_at')->get();
        return RegistrationResource::collection($registrations);
    }

    public function destroy(Registration $registration)
    {
        $registration->delete();
        return response()->noContent();
    }
}