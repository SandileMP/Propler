<?php
// Roundcube talks to the mail server by its public name, so the real certificate is checked.
$config['product_name'] = 'Propler Mail';
$config['support_url'] = '';
$config['managesieve_host'] = 'tls://' . getenv('MAIL_HOST') . ':4190';
$config['login_rate_limit'] = 3;
$config['session_lifetime'] = 60;
$config['display_version'] = false;
$config['language'] = 'en_GB';
// The mail server requires the sender to be the signed-in address.
$config['identities_level'] = 3;
$config['use_https'] = true;
$config['proxy_whitelist'] = [gethostbyname('caddy')];
$config['mail_domain'] = '%d';
if ($ca = getenv('TEST_CAFILE')) {
    foreach (['imap_conn_options', 'smtp_conn_options', 'managesieve_conn_options'] as $k) {
        $config[$k] = ['ssl' => ['cafile' => $ca, 'verify_peer' => true]];
    }
}
