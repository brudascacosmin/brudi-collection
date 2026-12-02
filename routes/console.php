<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;

Artisan::command('brudi:admin {email : Administrator email address}', function (): int {
    $email = $this->argument('email');
    $password = $this->secret('Password (12–72 characters)');
    $validator = Validator::make(compact('email', 'password'), [
        'email' => ['required', 'email', 'max:254', 'unique:users,email'],
        'password' => ['required', 'string', 'min:12', 'max:72', fn ($attribute, $value, $fail) => strlen($value) > 72 ? $fail('Use no more than 72 bytes.') : null],
    ]);

    if ($validator->fails()) {
        foreach ($validator->errors()->all() as $error) {
            $this->error($error);
        }

        return 1;
    }

    $admin = new User(['name' => 'Brudi administrator', 'email' => $email, 'password' => $password]);
    $admin->is_admin = true;
    $admin->save();
    $this->info('Administrator created.');

    return 0;
})->purpose('Create a Brudi Design administrator with a hidden password prompt');
