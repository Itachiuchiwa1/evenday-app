<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Registration extends Model
{
    public $timestamps = false;
    
    protected $fillable = ['event_id', 'first_name', 'last_name', 'email', 'registered_at'];
    
    protected $casts = [
        'registered_at' => 'datetime',
    ];
    
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }
}