<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    protected $fillable = ['title', 'description', 'date', 'location', 'capacity'];
    
    protected $casts = [
        'date' => 'datetime',
    ];
    
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }
}