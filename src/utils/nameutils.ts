/**
 *
 * helpful functions for mangling player or tournament names
 *
 **/

/**
 *	normalize	: turn a name into a searchable entity
 *
 * convert a string into a normalized version we can use as a unique id
 *
 * remove all commas, periods, ampersands
 * convert hyphens and spaces to underscores
 * remove any double underscores
 * make the name lower case
 * The string "Ted Jones-Davis, Jr." would becomes "ted_jones_davis_jr"
 *
 *
 *	@str 		: the string with the player's name
 *  @returns	: the normalized string
 **/
export const normalize = function (str: string) {
  str = str.replace(/,/g, ''); // remove any commas
  str = str.replace(/\./g, ''); // remove any periods
  str = str.replace(/\&/g, ''); // remove any ampersands
  str = str.replace(/\@/g, ''); // remove @ sign
  str = str.replace(/-/g, '_'); // replace hyphens with underscores
  str = str.replace(/\s/g, '_'); // replace spaces with underscores
  str = str.replace(/__+/g, '_'); // remove extra underscores
  str = str.toLowerCase();
  return str;
};

/**
 * expects Last,<sp>First format and will return First<sp>Last
 **/
export const reverseName = function (str: string) {
  const parts = str.split(',');

  if (parts.length < 2) {
    console.log("nameutils.reverseName: warning, couldn't reverse name " + str);
    return str;
  } else {
    return parts[1].trim() + ' ' + parts[0].trim();
  }
};

/**
 * attempts to match name1 and name2
 * returns:
 * -1 : no matching components
 *  0 : perfect match
 *  1 : last name match
 *  2 : last name and first letter of first name match
 *  3 : last name and first name match
 *
 * to improve matching chances, we normalize case and remove punctuation
 **/
export const fuzzyMatch = function (name1: string, name2: string) {
  name1 = name1.toLowerCase().replace(/[,\.\']/g, ''); // remove any punctuation
  name2 = name2.toLowerCase().replace(/[,\.\']/g, ''); // remove any punctuation

  // convert whitespace into matchable space characters
  name1 = name1.replace(/\s/g, ' ');
  name2 = name2.replace(/\s/g, ' ');

  // try the easiest thing first
  if (name1 == name2) {
    //		console.log( "found match at name1:'" + name1 + "' name2:'" + name2 + "'");
    return 0;
  }

  const words1 = name1.split(/\s/g);
  //	console.log( JSON.stringify( "words 1:" + words1 ) );
  const words2 = name2.split(/\s/g);
  //	console.log( JSON.stringify( "words 2:" + words2 ) );

  let result = 0;

  // compare last names first
  let word1 = words1.pop();
  let word2 = words2.pop();

  if (word1 == word2) {
    result++;

    // see if the last name was a modifier like jr, i, ii, iii
    if (word1 == 'jr' || word1 == 'i' || word1 == 'ii' || word1 == 'iii') {
      // then compare next to last word
      if (words1.length > 0 && words2.length > 0) {
        word1 = words1.pop();
        word2 = words2.pop();
        if (word1 == word2) {
          result++;
        }
      }
    }

    // now look at first name
    if (words1.length > 0 && words2.length > 0) {
      word1 = words1.shift();
      word2 = words2.shift();
      if (word1 == word2) {
        result++;

        // finally look at remainder
        while (words1.length > 0 && words2.length > 0) {
          word1 = words1.pop();
          word2 = words2.pop();
          if (word1 == word2) {
            result++;
          } else {
            break;
          }
        }
      }
    }
  }

  if (result > 0) {
    const matchTypes = [
      'exact',
      'last name',
      'last name/first name initial',
      'last name and first name',
    ];
    //		console.log( "found fuzzy match at name1:'" + name1 + "' name2:'" + name2 + "' - matched: " + matchTypes[result]);
  }

  return result > 0 ? result : -1;
};

//
// normalize golf channel name format to our standard
//
export const formatGolfChannelName = function (name: string) {
  // if players started on back nine, they will have an asterisk at the
  // end of their name.  remove that
  const ndx = name.indexOf('*');
  if (ndx >= 0) {
    name = name.substring(0, ndx);
  }

  const amateurTag = ' (a)';

  if (name.endsWith(amateurTag)) {
    name = name.substring(0, name.length - amateurTag.length);
    console.log('trimmed amateur tag from ' + name);
  }

  // golf channel puts them in last, first.  we want it to be [first] [last]
  return reverseName(name).trim();
};
