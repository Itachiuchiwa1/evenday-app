<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Http\Resources\EventResource;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EventController extends Controller
{
    public function index(Request $request)
    {
        $query = Event::withCount('registrations');
        
        if ($search = $request->query('search')) {
            $query->where('title', 'like', "%{$search}%");
        }
        
        if ($date = $request->query('date')) {
            $query->whereDate('date', $date);
        }
        
        $events = $query->orderBy('date')->get();
        
        return EventResource::collection($events);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title'       => 'required|string|max:100',
            'description' => 'nullable|string',
            'date'        => 'required|date',
            'location'    => 'required|string',
            'capacity'    => 'required|integer|min:1',
        ]);
        
        $event = Event::create($data);
        
        return new EventResource($event->loadCount('registrations'));
    }

    public function show(Event $event)
    {
        return new EventResource($event->loadCount('registrations'));
    }

    public function update(Request $request, Event $event)
    {
        $data = $request->validate([
            'title'       => 'sometimes|string|max:100',
            'description' => 'nullable|string',
            'date'        => 'sometimes|date',
            'location'    => 'sometimes|string',
            'capacity'    => 'sometimes|integer|min:1',
        ]);
        
        $event->update($data);
        
        return new EventResource($event->loadCount('registrations'));
    }

    public function destroy(Event $event)
    {
        $event->delete();
        return response()->noContent();
    }
}