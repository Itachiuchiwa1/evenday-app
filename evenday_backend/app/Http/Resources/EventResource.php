<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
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
}