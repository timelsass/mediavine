// external js: isotope.pkgd.js

// init Isotope
var iso = new Isotope( '.grid', {
    itemSelector: '.grid-item',
    layoutMode: 'masonry',
    // size the grid to its columns so it can be centered
    masonry: { fitWidth: true }
});

// bind filter button click
var filtersElem = document.querySelector('.filters-button-group');

filtersElem.addEventListener( 'click', function( event ) {

    // only work with buttons
    if ( !matchesSelector( event.target, 'button' ) ) {
        return;
    }
    var filterValue = event.target.getAttribute('data-filter');

    // use matching filter function
    iso.arrange({ filter: filterValue });
});

// change is-checked class on buttons
var buttonGroups = document.querySelectorAll('.button-group');
for ( var i=0, len = buttonGroups.length; i < len; i++ ) {
    var buttonGroup = buttonGroups[ i ];
    radioButtonGroup( buttonGroup );
}

function radioButtonGroup( buttonGroup ) {
    buttonGroup.addEventListener( 'click', function( event ) {

        // only work with buttons
        if ( !matchesSelector( event.target, 'button' ) ) {
            return;
        }

        buttonGroup.querySelector('.is-checked').classList.remove('is-checked');
        event.target.classList.add('is-checked');
    });
}

// Initiate lightbox selection.
const lightbox = GLightbox({
    touchNavigation: true,
    loop: true,
    autoplayVideos: true,
    selector: '.gallery-lightbox',
    openEffect: 'zoom',
    closeEffect: 'fade',
    height: '100vh', 
    width: '75vw',
    moreLength: 0, // show full descriptions on phones
});

// Paint spill: the first time the portfolio is scrolled to, paint pours from the
// top of the screen and pools from the bottom. The portfolio appears once it's full.
( function() {
    var section = document.getElementById( 'portfolio' ),
        svg = section.querySelector( '.spill svg' ),
        FILL_START = .8,    // seconds until the pool starts to rise
        FILL_TIME = 2.8;    // seconds for the pool to reach the top

    if ( !window.IntersectionObserver || matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
        return;
    }
    section.classList.add( 'pour' );
    section.querySelectorAll( '.button' ).forEach( function( button, i ) {
        button.style.setProperty( '--i', i );
    } );

    // Start once the section covers most of the screen.
    var starter = new IntersectionObserver( function( entries ) {
        if ( entries.some( function( e ) { return e.isIntersecting; } ) ) {
            starter.disconnect();
            pour();
        }
    }, { rootMargin: '0px 0px -60% 0px' } );
    starter.observe( section );

    // Bring tiles in as they reach the screen, one after another.
    function showTiles() {
        var tiles = new IntersectionObserver( function( entries ) {
            entries.filter( function( e ) { return e.isIntersecting; } ).forEach( function( e, i ) {
                e.target.style.setProperty( '--wait', Math.min( i, 8 ) * .09 + 's' );
                e.target.classList.add( 'tile-in' );
                tiles.unobserve( e.target );
            } );
        } );
        section.querySelectorAll( '.grid-item' ).forEach( function( tile ) {
            tiles.observe( tile );
        } );
    }

    function finish() {
        section.classList.add( 'filled' );
        svg.textContent = '';
        setTimeout( showTiles, 500 );
    }

    function pour() {
        var w = svg.clientWidth, h = svg.clientHeight,
            count = Math.max( 3, Math.min( 7, Math.round( w / 210 ) ) ),
            gap = 12, cols = Math.ceil( w / gap ) + 1,
            height = new Float32Array( cols ), speed = new Float32Array( cols ),
            swell = Math.min( 16, 6 + w / 110 ),
            gravity = 2 * h / .42,
            streams = [], drops = [], time = 0, last = null, level = h + 40;

        svg.setAttribute( 'viewBox', '0 0 ' + w + ' ' + h );

        function add( tag, attrs ) {
            var el = document.createElementNS( 'http://www.w3.org/2000/svg', tag );
            for ( var name in attrs ) {
                el.setAttribute( name, attrs[ name ] );
            }
            return svg.appendChild( el );
        }
        function clamp( n ) {
            return Math.max( 0, Math.min( 1, n ) );
        }

        // "LOADING" is dark, with a white copy that only shows where paint covers it.
        function label( attrs ) {
            attrs.x = '50%';
            attrs.y = '50%';
            attrs.dy = '.35em';
            var el = add( 'text', attrs );
            el.textContent = 'LOADING';
            return el;
        }

        var back = add( 'path', { fill: '#7cc4c7' } ),
            darkText = label( { fill: '#233b48' } ),
            paint = add( 'path', { fill: '#45a4a8' } ),
            falling = add( 'path', { fill: '#45a4a8' } ),
            shine = add( 'path', { fill: 'none', stroke: '#8fd0d2', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .7 } ),
            clip = add( 'clipPath', { id: 'paint-area' } ),
            clipPool = clip.appendChild( add( 'path', {} ) ),
            clipFalling = clip.appendChild( add( 'path', {} ) ),
            // Clipped by a wrapper, so the pulse doesn't resize the clip too.
            whiteText = add( 'g', { 'clip-path': 'url(#paint-area)' } ).appendChild( label( { fill: '#fff' } ) );

        for ( var i = 0; i < count; i++ ) {
            streams.push( {
                x: w * ( i + .5 + ( Math.random() - .5 ) * .5 ) / count,
                size: ( .7 + Math.random() * .8 ) * Math.min( 26, 12 + w / 90 ),
                start: .15 + ( ( i * 3 ) % count ) * .13 + Math.random() * .08,
                phase: Math.random() * 6,
                landed: false
            } );
        }

        function surface( x ) {
            var c = Math.max( 0, Math.min( cols - 1, Math.round( x / gap ) ) );
            return level + height[ c ] +
                swell * ( Math.sin( x / 130 + time * 3.2 ) + .6 * Math.sin( x / 71 - time * 4.4 ) );
        }
        function backSurface( x ) {
            return level - swell * .9 + swell * 1.1 * Math.sin( x / 165 - time * 2.6 ) + swell * .5 * Math.sin( x / 60 + time * 3.7 );
        }
        // Smooth curve through points.
        function curve( points ) {
            var d = '';
            for ( var i = 1; i < points.length - 1; i++ ) {
                var a = points[ i ], b = points[ i + 1 ];
                d += 'Q' + a[ 0 ].toFixed( 1 ) + ' ' + a[ 1 ].toFixed( 1 ) + ' ' +
                    ( ( a[ 0 ] + b[ 0 ] ) / 2 ).toFixed( 1 ) + ' ' + ( ( a[ 1 ] + b[ 1 ] ) / 2 ).toFixed( 1 );
            }
            var end = points[ points.length - 1 ];
            return 'M' + points[ 0 ][ 0 ].toFixed( 1 ) + ' ' + points[ 0 ][ 1 ].toFixed( 1 ) + d + 'L' + end[ 0 ].toFixed( 1 ) + ' ' + end[ 1 ].toFixed( 1 );
        }
        function pool( top ) {
            var points = [];
            for ( var x = -gap; x <= w + gap * 2; x += gap ) {
                points.push( [ x, top( x ) ] );
            }
            return curve( points ) + 'V' + ( h + 60 ) + 'H' + -gap + 'Z';
        }
        // Paint gathering along the top edge, heavier where it spills over.
        function rim() {
            return curve( Array.from( { length: cols + 2 }, function( _, c ) {
                var x = ( c - 1 ) * gap,
                    y = -8 + 22 * clamp( time / .8 ) + 4 * Math.sin( x / 47 + time * 2 );
                streams.forEach( function( s ) {
                    var off = ( x - s.x ) / ( s.size * 2.2 );
                    y += 30 * clamp( ( time - s.start + .15 ) / .4 ) * Math.exp( -off * off );
                } );
                return [ x, y ];
            } ) ) + 'V-20H' + -gap + 'Z';
        }
        function stream( s ) {
            var age = time - s.start;
            if ( age <= 0 ) {
                return '';
            }
            var head = gravity * age * age / 2, floor = surface( s.x ) + 14,
                left = [], right = [], glint = [];
            if ( head >= floor ) {
                if ( !s.landed ) {
                    s.landed = true;
                    splash( s, 9 );
                }
                head = floor;
            }
            var full = s.size * ( .8 + .7 * clamp( age / 1.6 ) );
            for ( var y = -10; ; y += 12 ) {
                y = Math.min( y, head );
                var half = full * ( .55 + .1 * Math.sin( y / 48 - time * 11 + s.phase ) + .9 * Math.exp( -Math.max( 0, y ) / 45 ) ),
                    x = s.x + 5 * Math.sin( y / 120 - time * 5 + s.phase );
                if ( s.landed ) {
                    half += full * 1.1 * Math.exp( -( head - y ) / 22 );
                } else {
                    var tip = head - y, round = full * 1.5;     // heavy rounded drop at the front
                    half += full * .35 * Math.exp( -Math.pow( ( tip - full ) / full, 2 ) );
                    half *= tip < round ? Math.sqrt( 1 - Math.pow( 1 - tip / round, 2 ) ) : 1;
                }
                left.push( [ x - half, y ] );
                right.unshift( [ x + half, y ] );
                if ( y > 40 && y < head - 40 ) {
                    glint.push( [ x - half * .45, y ] );
                }
                if ( y >= head ) {
                    break;
                }
            }
            if ( glint.length > 3 ) {
                shineD += curve( glint );
            }
            return curve( left ) + curve( right ).replace( 'M', 'L' ) + 'Z';
        }
        function splash( s, amount ) {
            for ( var i = 0; i < amount && drops.length < 60; i++ ) {
                drops.push( {
                    x: s.x + ( Math.random() - .5 ) * s.size * 2,
                    y: Math.min( h, surface( s.x ) ),
                    vx: ( Math.random() - .5 ) * 420,
                    vy: -( 220 + Math.random() * 420 ),
                    el: add( 'circle', { r: ( 2.5 + Math.random() * 6 ).toFixed( 1 ), fill: '#45a4a8' } )
                } );
            }
        }
        // Ripples: each column of the surface is a spring that pulls on its neighbors.
        function step( dt ) {
            time += dt;
            var u = clamp( ( time - FILL_START ) / FILL_TIME );
            level = h + 40 - ( h + 40 + swell * 4 + 30 ) * ( .45 * u + .55 * u * u * ( 3 - 2 * u ) );
            streams.forEach( function( s ) {
                if ( s.landed ) {
                    var c = Math.max( 1, Math.min( cols - 2, Math.round( s.x / gap ) ) );
                    speed[ c ] += ( 1300 + 2600 * Math.sin( time * 13 + s.phase ) ) * dt;
                }
            } );
            for ( var c = 0; c < cols; c++ ) {
                var l = height[ Math.max( 0, c - 1 ) ], r = height[ Math.min( cols - 1, c + 1 ) ];
                speed[ c ] += ( ( l + r - 2 * height[ c ] ) * 900 - height[ c ] * 14 - speed[ c ] * 1.6 ) * dt;
            }
            for ( c = 0; c < cols; c++ ) {
                height[ c ] = Math.max( -45, Math.min( 45, height[ c ] + speed[ c ] * dt ) );
            }
            drops = drops.filter( function( p ) {
                p.vy += 1500 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if ( p.vy > 0 && p.y > surface( p.x ) + 8 ) {
                    p.el.remove();
                    return false;
                }
                return true;
            } );
        }

        var shineD = '';
        function frame( now ) {
            var passed = last === null ? 0 : Math.min( .05, ( now - last ) / 1000 );
            last = now;
            for ( var n = Math.ceil( passed * 120 ), i = 0; i < n; i++ ) {
                step( passed / n );
            }
            if ( time >= FILL_START + FILL_TIME ) {
                finish();
                return;
            }
            streams.forEach( function( s ) {
                if ( s.landed && Math.random() < passed * 7 ) {
                    splash( s, 1 );
                }
            } );
            shineD = '';
            var poolD = pool( surface ), fallingD = rim() + streams.map( stream ).join( '' );
            paint.setAttribute( 'd', poolD );
            clipPool.setAttribute( 'd', poolD );
            falling.setAttribute( 'd', fallingD );
            clipFalling.setAttribute( 'd', fallingD );
            darkText.setAttribute( 'opacity', clamp( time / .3 ) );
            whiteText.setAttribute( 'opacity', clamp( ( FILL_START + FILL_TIME - time ) / .35 ) );
            back.setAttribute( 'd', pool( backSurface ) );
            shine.setAttribute( 'd', shineD );
            drops.forEach( function( p ) {
                p.el.setAttribute( 'cx', p.x.toFixed( 1 ) );
                p.el.setAttribute( 'cy', p.y.toFixed( 1 ) );
            } );
            requestAnimationFrame( frame );
        }
        requestAnimationFrame( frame );
    }
} )();

// Skills: ease each part in as it reaches the screen.
( function() {
    var skills = document.getElementById( 'skills' ),
        intro = skills.querySelector( '.skills-intro' );

    if ( !window.IntersectionObserver || matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) {
        return;
    }

    // Wrap each word of the intro so they can follow one another.
    var words = intro.textContent.trim().split( /\s+/ );
    intro.textContent = '';
    words.forEach( function( word, i ) {
        var span = document.createElement( 'span' );
        span.textContent = word;
        span.style.setProperty( '--i', i );
        intro.append( span, ' ' );
    } );
    skills.querySelectorAll( '.tech' ).forEach( function( list ) {
        Array.from( list.children ).forEach( function( item, i ) {
            item.style.setProperty( '--i', i );
        } );
    } );
    skills.classList.add( 'reveal' );

    var parts = new IntersectionObserver( function( entries ) {
        var cards = 0;
        entries.forEach( function( e ) {
            if ( !e.isIntersecting ) {
                return;
            }
            if ( e.target.matches( '.skill-card' ) ) {
                e.target.style.setProperty( '--wait', cards++ * .14 + 's' );
            }
            e.target.classList.add( 'in' );
            parts.unobserve( e.target );
        } );
    }, { rootMargin: '0px 0px -10% 0px' } );
    skills.querySelectorAll( '.title, .skills-intro, .skill-card' ).forEach( function( part ) {
        parts.observe( part );
    } );
} )();
