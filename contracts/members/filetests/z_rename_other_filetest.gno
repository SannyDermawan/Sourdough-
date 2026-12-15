// PKGPATH: gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/members/filetests/z_rename_other_filetest

// Someone without a profile cannot rename one.
package z_rename_other_filetest

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/members"
)

func main(cur realm) {
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("alice")))
	members.Join(cross(cur), "alice")
	testing.SetRealm(testing.NewUserRealm(testutils.TestAddress("bob")))
	members.Rename(cross(cur), "alice2")
}

// Error:
// this address is not a member
